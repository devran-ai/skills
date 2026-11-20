"""Unit tests for src/skills/author-voice/scripts/lint.py (stdlib unittest)."""
import datetime as dt
import importlib.util
import json
import os
import subprocess
import sys
import tempfile
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SKILL = os.path.join(ROOT, "plugins", "author-voice", "skills", "author-voice")
LINT = os.path.join(SKILL, "scripts", "lint.py")

spec = importlib.util.spec_from_file_location("av_lint", LINT)
av = importlib.util.module_from_spec(spec)
spec.loader.exec_module(av)
FACTS = av.load_facts()
TODAY = dt.date.fromisoformat(FACTS["verified"])


def run(text, channel="linkedin", **kw):
    kw.setdefault("today", TODAY)
    return av.lint(text, channel, facts=FACTS, **kw)


CLEAN = ("We moved the regression suite from Tosca to Playwright last quarter.\n\n"
         "The first thing that broke was test data: every TestCase assumed a fresh customer record.\n\n"
         "We now create the record through the API before each test.")


class FactsFile(unittest.TestCase):
    def test_all_channels_present_and_well_formed(self):
        self.assertEqual(set(FACTS["channels"]), set(av.CHANNELS))
        for ch, facts in FACTS["channels"].items():
            self.assertIn("check_sources", facts, ch)
            for key, fact in facts.items():
                if isinstance(fact, dict):
                    self.assertTrue(key.endswith(("_max_chars", "_max", "_max_seconds", "_max_items",
                                                  "_counts_as_chars", "_before_more")), key)
                    for f in ("value", "status", "source", "verified"):
                        self.assertIn(f, fact, (ch, key))
                    self.assertIn(fact["status"], ("official", "secondary", "observed", "unverified", "skill default"))
                    dt.date.fromisoformat(fact["verified"])

    def test_ascii_only(self):
        with open(av.FACTS_PATH, encoding="utf-8") as fh:
            fh.read().encode("ascii")


class CleanDraft(unittest.TestCase):
    def test_clean_linkedin_post_has_no_errors(self):
        r = run(CLEAN)
        self.assertEqual(r["errors"], [])

    def test_dates_and_versions_are_not_personal_data(self):
        r = run("Released on 2026-11-18 with Playwright 1.57 and Node.js 22.11.0 on port 8080.")
        self.assertEqual([e for e in r["errors"] if "possible" in e], [])


class Limits(unittest.TestCase):
    def test_x_link_counts_as_23(self):
        text = "a" * 250 + " https://example.com/" + "b" * 200
        self.assertEqual(av.x_weighted_length(text), 250 + 1 + 23)
        self.assertEqual(run(text, "x")["errors"], [])

    def test_x_over_limit_is_error(self):
        self.assertTrue(any("limit 280" in e for e in run("word " * 60, "x")["errors"]))

    def test_x_cjk_counts_double(self):
        self.assertEqual(av.x_weighted_length("\u6f22\u5b57"), 4)

    def test_bluesky_graphemes(self):
        self.assertEqual(av.grapheme_estimate("e\u0301"), 1)
        self.assertEqual(av.grapheme_estimate("\U0001F469\u200d\U0001F4BB"), 1)
        self.assertTrue(run("x" * 301, "bluesky")["errors"])
        self.assertFalse(run("x" * 300, "bluesky")["errors"])

    def test_unverified_limit_is_warning_only(self):
        r = run("x" * 230, "linkedin", field="headline")
        self.assertEqual(r["errors"], [])
        self.assertTrue(any("headline" in w for w in r["warnings"]))

    def test_unknown_field_warns(self):
        r = run("Short title", "reddit", field="bio")
        self.assertTrue(any("no built-in limit" in w for w in r["warnings"]))


class Hashtags(unittest.TestCase):
    def test_instagram_cap_is_error(self):
        r = run("Post text. #a #b #c #d #e #f", "instagram")
        self.assertTrue(any("hashtags" in e for e in r["errors"]))

    def test_linkedin_recommendation_is_warning(self):
        r = run(CLEAN + "\n\n#qa #testing #playwright #tosca", "linkedin")
        self.assertEqual(r["errors"], [])
        self.assertTrue(any("recommended" in w for w in r["warnings"]))

    def test_url_fragment_is_not_a_hashtag(self):
        r = run("See https://example.com/page#section for details.", "x")
        self.assertFalse(any("hashtag" in w for w in r["warnings"] + r["errors"]))


class Mechanics(unittest.TestCase):
    def test_banned_phrase(self):
        r = run("Excited to share that we shipped it.")
        self.assertTrue(any("banned phrase" in e for e in r["errors"]))

    def test_generic_closer(self):
        r = run(CLEAN + "\n\nThoughts?")
        self.assertTrue(any("banned phrase" in e for e in r["errors"]))

    def test_unicode_bold(self):
        r = run("\U0001D5E7\U0001D5F2\U0001D600\U0001D601 results")
        self.assertTrue(any("Unicode bold" in e for e in r["errors"]))

    def test_emoji_and_symbol_bullets(self):
        r = run("Results:\n\u2705 faster\n\u2022 cheaper\n\U0001F680 shipped")
        self.assertTrue(any("lines 2, 3, 4" in e and "bullets" in e for e in r["errors"]), r["errors"])

    def test_single_leading_emoji_is_a_warning(self):
        r = run("\U0001F468\u200d\U0001F469\u200d\U0001F467 Our page objects got simpler.", "x")
        self.assertEqual(r["errors"], [])
        self.assertTrue(any("starts with an emoji" in w for w in r["warnings"]))

    def test_private_values_in_code_are_warnings(self):
        draft = ("Call it:\n\n```bash\ncurl http://10.20.30.40/api -u ops@client-mail.example\nssh build01.corp\n```\n\n"
                 "Then `ping 10.20.30.41`.")
        r = run(draft, "blog")
        self.assertEqual(r["errors"], [])
        joined = " ".join(r["warnings"])
        for label in ("email address in code", "IP address in code", "internal host name in code"):
            self.assertIn(label, joined)

    def test_markdown_bold_allowed_in_blog_only(self):
        self.assertTrue(any("Markdown bold" in e for e in run("Select **Run**.", "linkedin")["errors"]))
        self.assertFalse(any("Markdown bold" in e for e in run("Select **Run**.", "blog")["errors"]))

    def test_dash_rationing_is_warning(self):
        r = run("One \u2014 two \u2014 three \u2014 four.")
        self.assertEqual(r["errors"], [])
        self.assertTrue(any("dashes" in w for w in r["warnings"]))

    def test_ai_patterns_are_warnings(self):
        r = run("Playwright serves as a robust tool, highlighting the importance of quality.")
        self.assertEqual(r["errors"], [])
        joined = " ".join(r["warnings"])
        self.assertIn("serves as", joined)
        self.assertIn("robust", joined)
        self.assertIn("-ing", joined)

    def test_glossary_spelling(self):
        r = run("We run Github Actions with Javascript.")
        joined = " ".join(r["warnings"])
        self.assertIn("GitHub", joined)
        self.assertIn("JavaScript", joined)


class PersonalData(unittest.TestCase):
    def test_patterns(self):
        cases = {
            "Mail me at jane.doe@example.org": "email",
            "Call +31 6 1234 5678 today": "phone",
            "Pay to NL91 ABNA 0417 1643 00": "IBAN",
            "The server 10.20.30.40 failed": "IP address",
            "Reached build01.corp over VPN": "internal host",
        }
        for text, label in cases.items():
            r = run(text)
            self.assertTrue(any(label in e for e in r["errors"]), (text, r["errors"]))


class Disclosure(unittest.TestCase):
    PROFILE = "## Boundaries\nVendor relationships:\nAcmeTest: partner\nOtherCo: free licence\n\n## Style\n"

    def test_parse_vendors(self):
        self.assertEqual(av.parse_vendors(self.PROFILE), ["AcmeTest", "OtherCo"])
        self.assertEqual(av.parse_vendors("Vendor relationships:\n<vendor>: <type>\n"), [])

    def test_missing_disclosure_is_error(self):
        r = run("We tried AcmeTest on our suite and it cut run time.", vendors=["AcmeTest"])
        self.assertTrue(any("disclosure" in e for e in r["errors"]))

    def test_disclosure_in_first_line_passes(self):
        r = run("Ad: AcmeTest is a partner of mine.\n\nWe tried AcmeTest on our suite.", vendors=["AcmeTest"])
        self.assertFalse(any("disclosure" in e for e in r["errors"]))

    def test_no_vendor_no_label_needed(self):
        self.assertFalse(any("disclosure" in e for e in run(CLEAN, vendors=["AcmeTest"])["errors"]))


class FactsAge(unittest.TestCase):
    def test_stale_facts_warn(self):
        r = run(CLEAN, today=TODAY + dt.timedelta(days=120))
        self.assertTrue(any("last verified" in w for w in r["warnings"]))

    def test_fresh_facts_do_not_warn(self):
        self.assertFalse(any("last verified" in w for w in run(CLEAN)["warnings"]))


class Batch(unittest.TestCase):
    def test_lookalike_openings_and_closings(self):
        items = ["Thanks Ana, good point about waits. We fixed it with web-first assertions.",
                 "Thanks Ana, good point about data. We seed it through the API instead.",
                 "Different reply entirely, about locators and roles in our setup."]
        out = av.lookalikes(items)
        self.assertTrue(any("open the same way" in w for w in out))


class FalsePositives(unittest.TestCase):
    """Realistic clean drafts that must not fail (found in the independent review)."""

    def test_ai_pair_programmer_is_not_banned(self):
        self.assertEqual(run("I used Claude as an AI pair programmer for the page objects.")["errors"], [])

    def test_date_range_is_not_a_phone_number(self):
        self.assertEqual(run("The pilot ran (2026-01-05 - 2026-03-31) on one team.")["errors"], [])

    def test_code_is_left_out_of_privacy_and_style_checks(self):
        draft = ("Clone it and start the stack:\n\n```bash\ngit clone git@github.com:org/repo.git\n"
                 "docker run -p 0.0.0.0:8080:80 app --host host.docker.internal\n```\n\n"
                 "Then run `npx playwright test` - it uses the `baseURL` - from the config.")
        r = run(draft, "blog")
        self.assertEqual(r["errors"], [])
        self.assertFalse(any("dashes" in w for w in r["warnings"]))

    def test_issue_numbers_are_not_hashtags(self):
        r = run("Fixed in PR #482 and issue #17. #playwright", "x")
        self.assertFalse(any("hashtag" in w for w in r["warnings"] + r["errors"]))

    def test_markdown_images_are_not_exclamations(self):
        r = run("Setup:\n\n![Trace viewer](a.png)\n\n![Report](b.png)", "blog")
        self.assertFalse(any("exclamation" in w for w in r["warnings"]))

    def test_qa_terms_are_not_filler(self):
        r = run("We test the user journey with robust locators and record landscape video on tablets.")
        self.assertFalse(any("filler" in w for w in r["warnings"]))

    def test_profile_none_and_following_fields(self):
        self.assertEqual(av.parse_vendors("Vendor relationships: none\n"), [])
        self.assertEqual(av.parse_vendors("Vendor relationships:\nnone\n"), [])
        filled = "Vendor relationships:\nAcmeTest: partner\nPublicly shareable identifiers: example.dev\n"
        self.assertEqual(av.parse_vendors(filled), ["AcmeTest"])
        r = run("None of the retries helped.", vendors=av.parse_vendors("Vendor relationships: none\n"))
        self.assertEqual(r["errors"], [])

    def test_emoji_in_text_is_a_warning(self):
        r = run("Shipped the new suite today \U0001F680")
        self.assertEqual(r["errors"], [])
        self.assertTrue(any("emoji" in w for w in r["warnings"]))


class Counting(unittest.TestCase):
    def test_x_emoji_sequence_counts_two(self):
        family = "\U0001F468\u200d\U0001F469\u200d\U0001F467"
        self.assertEqual(av.x_weighted_length(family + " ok"), 5)
        self.assertEqual(av.x_weighted_length("\U0001F44D\U0001F3FD"), 2)

    def test_x_bare_domain_counts_as_url(self):
        self.assertEqual(av.x_weighted_length("see example.com/" + "a" * 60), 4 + 23)

    def test_threads_counts_only_emoji_by_bytes(self):
        text = "\u015fu " * 34
        self.assertEqual(av.threads_length(text), len(text))
        self.assertEqual(av.threads_length("ok \U0001F680"), 3 + 4)


class Encoding(unittest.TestCase):
    def test_cp1252_console_does_not_crash(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "tr.txt")
            with open(p, "w", encoding="utf-8") as fh:
                fh.write("Bu \u015fekilde Github kullan\u0131yoruz, leverage ile.")
            env = dict(os.environ, PYTHONIOENCODING="cp1252")
            out = subprocess.run([sys.executable, LINT, "--channel", "linkedin", p],
                                 capture_output=True, env=env)
            self.assertEqual(out.returncode, 0, out.stderr.decode("utf-8", "replace"))
            self.assertIn("Github", out.stdout.decode("utf-8", "replace"))


class Cli(unittest.TestCase):
    def test_exit_codes_and_json(self):
        with tempfile.TemporaryDirectory() as d:
            good = os.path.join(d, "good.txt")
            bad = os.path.join(d, "bad.txt")
            with open(good, "w", encoding="utf-8") as fh:
                fh.write(CLEAN)
            with open(bad, "w", encoding="utf-8") as fh:
                fh.write("Excited to share this!")
            ok = subprocess.run([sys.executable, LINT, "--channel", "linkedin", good],
                                capture_output=True, text=True)
            self.assertEqual(ok.returncode, 0, ok.stdout + ok.stderr)
            ko = subprocess.run([sys.executable, LINT, "--channel", "linkedin", "--json", bad],
                                capture_output=True, text=True)
            self.assertEqual(ko.returncode, 1)
            self.assertTrue(json.loads(ko.stdout)["items"][0]["errors"])

    def test_batch_cli(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "replies.txt")
            with open(p, "w", encoding="utf-8") as fh:
                fh.write("Thanks Ana, the waits were the issue.\n---\nThanks Ana, the waits were the issue too.\n")
            out = subprocess.run([sys.executable, LINT, "--channel", "x", "--batch", p],
                                 capture_output=True, text=True)
            self.assertIn("item 2", out.stdout)
            self.assertIn("open the same way", out.stdout)


if __name__ == "__main__":
    unittest.main()
