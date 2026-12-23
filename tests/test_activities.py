import copy
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient

from src.app import activities, app


class ActivityApiTests(unittest.TestCase):
    def setUp(self):
        self.initial_activities = {
            "Chess Club": {
                "description": "Play chess",
                "schedule": "Fridays",
                "max_participants": 12,
                "participants": ["one@example.com"],
            },
            "Art Club": {
                "description": "Make art",
                "schedule": "Wednesdays",
                "max_participants": 16,
                "participants": [],
            },
        }
        patcher = patch.dict(activities, copy.deepcopy(self.initial_activities), clear=True)
        patcher.start()
        self.addCleanup(patcher.stop)
        self.client = TestClient(app)

    def test_root_redirects_to_web_app(self):
        response = self.client.get("/", follow_redirects=False)

        self.assertEqual(response.status_code, 307)
        self.assertEqual(response.headers["location"], "/static/index.html")

    def test_get_activities_returns_activity_details(self):
        response = self.client.get("/activities")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), self.initial_activities)

    def test_signup_is_visible_in_activity_listing(self):
        email = "two+chess@example.com"
        response = self.client.post(
            "/activities/Chess%20Club/signup", params={"email": email}
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["message"], f"Signed up {email} for Chess Club")
        listing = self.client.get("/activities").json()
        self.assertEqual(listing["Chess Club"]["participants"], ["one@example.com", email])
        self.assertEqual(listing["Art Club"], self.initial_activities["Art Club"])

    def test_signup_errors_leave_activities_unchanged(self):
        cases = [
            ("/activities/Chess%20Club/signup", {"email": "one@example.com"}, 400,
             "Student already signed up for this activity"),
            ("/activities/Unknown/signup", {"email": "new@example.com"}, 404,
             "Activity not found"),
            ("/activities/Chess%20Club/signup", {}, 422, None),
        ]
        for path, params, status, detail in cases:
            with self.subTest(path=path, params=params):
                response = self.client.post(path, params=params)
                self.assertEqual(response.status_code, status)
                if detail is not None:
                    self.assertEqual(response.json()["detail"], detail)
                self.assertEqual(self.client.get("/activities").json(), self.initial_activities)

    def test_signup_then_unregister_restores_participant_list(self):
        params = {"email": "two+chess@example.com"}
        path = "/activities/Chess%20Club/signup"

        self.assertEqual(self.client.post(path, params=params).status_code, 200)
        self.assertEqual(self.client.delete(path, params=params).status_code, 200)
        self.assertEqual(self.client.get("/activities").json(), self.initial_activities)


if __name__ == "__main__":
    unittest.main()
