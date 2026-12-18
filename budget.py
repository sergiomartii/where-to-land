from dataclasses import dataclass
from decimal import Decimal


@dataclass(frozen=True)
class BudgetResult:
    initial_cost: float
    weekly_cost: float
    remaining: float
    available_after_reserve: float
    weeks: int | None


def calculate_budget(
    budget: int,
    reserve: int,
    temporary_stay: float,
    bond: float,
    weekly_rent: float,
    weekly_transport: float,
    weekly_basics: float,
) -> BudgetResult:
    initial_cost = Decimal(str(temporary_stay)) + Decimal(str(bond))
    weekly_cost = sum(Decimal(str(cost)) for cost in (weekly_rent, weekly_transport, weekly_basics))
    remaining = budget - initial_cost
    available = remaining - reserve
    weeks = int(max(0, available) // weekly_cost) if weekly_cost else None
    return BudgetResult(float(initial_cost), float(weekly_cost), float(remaining), float(available), weeks)
