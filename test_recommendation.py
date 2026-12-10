import unittest

from recommendation import MONTHS, recommend_destination


class RecommendationTest(unittest.TestCase):
    def test_january_recommends_melbourne(self):
        self.assertEqual(
            recommend_destination("Enero"),
            ("Melbourne", "En enero, la precipitación media es de 40 mm en Melbourne y 466 mm en Darwin."),
        )

    def test_july_recommends_darwin(self):
        self.assertEqual(
            recommend_destination("Julio"),
            ("Darwin", "En julio, la precipitación media es de 1 mm en Darwin y 39 mm en Melbourne."),
        )

    def test_every_month_has_a_recommendation(self):
        for month in MONTHS:
            with self.subTest(month=month):
                city, explanation = recommend_destination(month)
                self.assertIn(city, {"Melbourne", "Darwin"})
                self.assertIn(month.lower(), explanation)
