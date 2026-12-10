from dataclasses import dataclass


@dataclass(frozen=True)
class BudgetResult:
    initial_cost: int
    weekly_cost: int
    remaining: int
    available_after_reserve: int
    weeks: int | None


def calculate_budget(
    budget: int,
    reserve: int,
    temporary_stay: int,
    bond: int,
    weekly_rent: int,
    weekly_transport: int,
    weekly_basics: int,
) -> BudgetResult:
    initial_cost = temporary_stay + bond
    weekly_cost = weekly_rent + weekly_transport + weekly_basics
    remaining = budget - initial_cost
    available = remaining - reserve
    weeks = max(0, available) // weekly_cost if weekly_cost else None
    return BudgetResult(initial_cost, weekly_cost, remaining, available, weeks)
