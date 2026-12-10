import unittest

from budget import calculate_budget


class BudgetTest(unittest.TestCase):
    def test_planned_example_covers_four_weeks(self):
        result = calculate_budget(2000, 200, 200, 600, 150, 20, 80)
        self.assertEqual(result.initial_cost, 800)
        self.assertEqual(result.weekly_cost, 250)
        self.assertEqual(result.remaining, 1200)
        self.assertEqual(result.available_after_reserve, 1000)
        self.assertEqual(result.weeks, 4)

    def test_shortfall_remains_visible_and_weeks_are_zero(self):
        result = calculate_budget(800, 200, 200, 600, 150, 20, 80)
        self.assertEqual(result.available_after_reserve, -200)
        self.assertEqual(result.weeks, 0)

    def test_weeks_are_whole_and_zero_weekly_spend_is_undefined(self):
        self.assertEqual(calculate_budget(1999, 200, 200, 600, 150, 20, 80).weeks, 3)
        self.assertIsNone(calculate_budget(2000, 200, 200, 600, 0, 0, 0).weeks)
