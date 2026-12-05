"""Missing money must not crash the truth-scan refresh.

Production: the scheduled refresh for company 40 failed with
TypeError: unsupported operand type(s) for +=: 'NoneType' and 'float'
The 12-month cash forecast starts its running total at cash_balance, and
that column is nullable on purpose (NULL means cash was never provided).

Missing expense buckets and transaction amounts are different: those columns
default to 0, so a NULL is "not entered" and adds as 0. Missing cash is not
zeroed — a forecast that starts at 0 reads as out of cash.
"""
from datetime import date

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from server.core.db import Base
from server.models.company import Company
from server.models.customer import CustomerRecord
from server.models.financial import FinancialRecord
from server.models.transaction import TransactionRecord
import server.truth.truth_scan as ts


@pytest.fixture
def db():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(
        engine,
        tables=[
            Company.__table__,
            FinancialRecord.__table__,
            TransactionRecord.__table__,
            CustomerRecord.__table__,
        ],
    )
    session = sessionmaker(bind=engine)()
    yield session
    session.close()


def _company(db):
    company = Company(user_id=1, name="Co 40", currency="USD")
    db.add(company)
    db.commit()
    db.refresh(company)
    return company


def _record(db, company_id, **overrides):
    fields = dict(
        revenue=10_000,
        cogs=None,
        opex=None,
        payroll=15_000,
        other_costs=None,
        marketing_expense=None,
        cash_balance=None,
    )
    fields.update(overrides)
    db.add(FinancialRecord(
        company_id=company_id,
        period_start=date(2026, 11, 1),
        period_end=date(2026, 11, 30),
        **fields,
    ))
    db.commit()


def _scan(db, company, monkeypatch):
    monkeypatch.setattr(ts, "get_benchmarks", lambda *a, **k: [])
    return ts.compute_truth_scan(company, db)


def test_missing_cash_does_not_accumulate_none(db, monkeypatch):
    """The refresh crash: current_cash starts as None, then += a float."""
    company = _company(db)
    _record(db, company.id)
    db.add(TransactionRecord(
        company_id=company.id,
        txn_date=date(2026, 11, 15),
        amount=None,
    ))
    db.commit()

    out = _scan(db, company, monkeypatch)
    metrics = out["metrics"]

    # Unknown cash is omitted, not plotted from zero.
    assert metrics["cash_balance"] is None
    assert metrics["cash_not_provided"] is True
    assert metrics["cash_flow_forecast"] is None
    assert metrics["runway_p50"] is None
    # NULL expense buckets add as 0. Burn is payroll - revenue.
    assert metrics["total_expenses"] == 15_000
    assert metrics["net_burn"] == 5_000
    # NULL transaction amount adds as 0, so concentration is empty rather than a crash.
    assert metrics["concentration_top1"] == 0


def test_known_cash_still_accumulates_when_expenses_are_missing(db, monkeypatch):
    """Sibling sums treat a missing expense as 0. A real cash balance still runs."""
    company = _company(db)
    _record(db, company.id, cash_balance=50_000, mom_growth=10)

    out = _scan(db, company, monkeypatch)
    forecast = out["metrics"]["cash_flow_forecast"]

    assert len(forecast) == 12
    # Month 1 at 10% growth: revenue 10000 * 1.10, expenses 15000 * 1.02.
    # net = 11000 - 15300 = -4300; cash starts at 50000, not at 0.
    assert forecast[0]["inflow"] == 11000
    assert forecast[0]["outflow"] == 15300
    assert forecast[0]["net"] == -4300
    assert forecast[0]["cash_balance"] == 45700
