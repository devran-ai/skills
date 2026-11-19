#!/usr/bin/env python3
"""Deterministic checks for author-voice drafts. Standard library only, no network, Python 3.8+.

Errors (exit code 1) are rule breaks: limits, banned phrases, Unicode bold,
emoji or symbol bullets, personal-data patterns, a missing disclosure.
Warnings (exit code 0) are judgement aids for the author: AI-sounding
patterns, emoji, dashes, long sentences, glossary spellings, look-alike drafts.
Code blocks and inline code are left out of the style and personal-data checks.

Usage:
  lint.py --channel linkedin draft.txt
  lint.py --channel x --field text --profile profile.md draft.txt
  lint.py --channel linkedin --batch replies.txt   (items separated by a line '---')
  lint.py --channel x --json draft.txt
"""
import argparse
import datetime as _dt
import json
import os
import re
import sys
import unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
FACTS_PATH = os.path.join(HERE, "..", "assets", "platform-facts.json")

CHANNELS = ("linkedin", "blog", "x", "instagram", "youtube", "tiktok",
            "threads", "facebook", "reddit", "bluesky", "newsletter")
FIELDS = ("text", "title", "description", "bio", "headline", "about",
          "subject", "preview", "alt_text")
HARD_HASHTAG_CAP = {"instagram"}             # a platform cap, not a recommendation
MARKDOWN_CHANNELS = {"blog", "newsletter", "reddit"}
FACTS_MAX_AGE_DAYS = 90
ZWJ, VS15, VS16 = "\u200d", "\ufe0e", "\ufe0f"

BANNED_PHRASES = [
    r"\bI just (?:completed|finished)\b", r"\bexcited to share\b",
    r"\bhappy to announce\b", r"\bproud to (?:have|announce|share)\b",
    r"\bhere'?s what I learned\b", r"\bthree key takeaways\b",
    r"\bkey learnings\b", r"\bthis course taught me\b",
    r"\bit reframed how I think\b", r"^\s*onwards[.!]?\s*$",
    r"\bthe takeaway\?", r"\blet that sink in\b", r"\bread that again\b",
    r"\bcomment ['\"]?yes\b", r"^\s*(?:agree|thoughts)\?\s*$",
    r"\bwhat'?s your experience\?", r"\bwhat are your thoughts\?",
    r"\bcertainly!", r"\bI hope this helps\b", r"\bas of my knowledge cutoff\b",
    r"\bas an AI (?:language )?model\b", r"\bas an AI, I\b",
    r"\bin today'?s (?:fast-paced|digital|ever-changing)\b",
    r"\blike and share\b", r"\bsmash (?:that|the) like\b",
]
# Filler words; the lookarounds keep common QA terms ("user journey", "landscape mode").
FILLER_WORDS = [
    r"leverag(?:e|es|ed|ing)", r"seamless(?:ly)?", r"delves?", r"tapestry", r"realm", r"testament",
    r"pivotal", r"crucial", r"underscores?", r"showcas(?:e|es|ing)", r"vibrant", r"game[- ]changer",
    r"(?<!user )(?<!customer )(?<!test )journey", r"unlock", r"empower", r"elevate", r"dive deep",
    r"deep dive", r"ever-evolving", r"synergy", r"robust(?! locator)",
    r"landscape(?! mode)(?! orientation)(?! video)(?! format)",
]
AI_PATTERNS = [
    (r"\b(?:is|was|it's|it is)n'?t (?:just |only )?(?:about )?[^.,;\n]{1,40}[,.;] (?:it's|it is|but)\b",
     "negative parallelism ('it isn't X, it's Y')"),
    (r"\bnot just [^.,;\n]{1,40}, but\b", "negative parallelism ('not just X, but Y')"),
    (r"\b(?:serves|stands|acts) as\b", "copula avoidance ('serves as')"),
    (r"\b(?:could|might|may) potentially\b", "stacked hedge"),
    (r"\b(?:in conclusion|ultimately|in summary)\b", "summary closer"),
    (r", (?:highlighting|underscoring|showcasing|ensuring|fostering|emphasizing)\b",
     "'-ing' tail of vague significance"),
    (r"\b(?:studies|experts|research) (?:show|say|suggest)s?\b", "vague attribution"),
]
GLOSSARY = {
    r"\bJavascript\b": "JavaScript", r"\bTypescript\b": "TypeScript",
    r"\bGithub\b": "GitHub", r"\bGitlab\b": "GitLab",
    r"\bNode\.?JS\b|\bNodejs\b|\bnode\.js\b": "Node.js",
    r"\bAzure Devops\b|\bAzure DevOPS\b": "Azure DevOps",
    r"\bGitHub actions\b": "GitHub Actions",
    r"\bplay wright\b|\bPlayWright\b": "Playwright",
    r"\bTOSCA\b": "Tosca (Tricentis Tosca)", r"\bPEGA\b": "Pega",
    r"\bMacOS\b|\bMacOs\b|\bmacos\b": "macOS", r"\bIOS\b": "iOS",
    r"\bkubernetes\b": "Kubernetes", r"\bPostgres SQL\b|\bPostgreSql\b": "PostgreSQL",
    r"\bSelenium Webdriver\b": "Selenium WebDriver", r"\bJmeter\b": "JMeter",
}
EMOJI_RANGES = "\U0001F000-\U0001FAFF\u2600-\u27bf\u2b00-\u2bff\u2300-\u23ff"
EMOJI_CLUSTER = re.compile(
    "[\U0001F1E6-\U0001F1FF]{2}"
    "|[0-9#*]" + VS16 + "?\u20e3"
    "|[" + EMOJI_RANGES + "][" + VS15 + VS16 + "\U0001F3FB-\U0001F3FF]?"
    "(?:" + ZWJ + "[" + EMOJI_RANGES + "][" + VS15 + VS16 + "\U0001F3FB-\U0001F3FF]?)*")
SYMBOL_BULLET = re.compile(
    "^\\s*(?:[\u2022\u25aa\u25ab\u25cf\u25cb\u25a0\u25a1\u2023\u2043\u2219\u27a1\u2192\u21d2"
    "\u2794\u279c\u25b6\u25ba\u2713\u2714\u2705\u274c\u2757\u2b50\u2728]|[\U0001F300-\U0001FAFF])")
UNICODE_BOLD = re.compile("[\U0001D400-\U0001D7FF]")
EMAIL = re.compile(r"\b[\w.+-]+@[\w-]+\.[\w.-]+\b")
PHONE = re.compile(r"(?<![\w.])(?:\+|00|0|\()\d?[\d ()-]{7,}\d(?![\w.])")
DATES = re.compile(r"\b\d{4}-\d{2}-\d{2}\b|(?<![\d.])\d{1,2}([./-])\d{1,2}\1\d{2,4}(?![\d.])|\b(?:19|20)\d{2}\s*[-/]\s*(?:19|20)\d{2}\b")
IBAN = re.compile(r"\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,7}(?: ?[A-Z0-9]{1,3})?\b")
IPV4 = re.compile(r"\b(?:\d{1,3}\.){3}\d{1,3}\b")
INTERNAL_HOST = re.compile(r"\b[\w-]+\.(?:local|internal|corp|lan|intranet)\b", re.I)
TLDS = "com|org|net|io|dev|ai|app|co|nl|de|uk|eu|be|fr|me|info|tech|blog|xyz|site|page|ly|gg|tv|us|ca"
URL = re.compile(r"https?://\S+|\bwww\.\S+|\b(?:[a-z0-9-]+\.)+(?:" + TLDS + r")\b(?:/[^\s)]*)?", re.I)
HASHTAG = re.compile(r"(?<![\w&/])#(?=[^\W\d_])\w[\w-]*", re.UNICODE)
FENCED = re.compile(r"```.*?(?:```|\Z)|~~~.*?(?:~~~|\Z)", re.S)
INLINE_CODE = re.compile(r"`[^`\n]+`")
MD_IMAGE = re.compile(r"!\[[^\]]*\]\([^)]*\)")
DISCLOSURE = re.compile(
    r"(?:^|\W)(?:#ad\b|ad:|advertisement|sponsored|paid partnership|paid link|"
    r"disclosure:|I work (?:at|for)|my employer|partner(?:ed)? with|"
    r"(?:gave|sent|got) me (?:a )?free|free licen[cs]e)", re.I)
PROFILE_FIELDS = re.compile(
    r"^\s*(?:role|audience|channels|content language|conversation language|english variant|country|"
    r"employer social-media policy|clients or topics|never disclose|publicly shareable|openings|dashes|"
    r"words you use|voice confidence|voice guide built from|profile date|approved first-person|personal versus)\b", re.I)
NONE_WORDS = {"none", "n/a", "na", "-", "no", "nil"}


def load_facts(path=FACTS_PATH):
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def strip_code(text):
    return INLINE_CODE.sub(" ", FENCED.sub(" ", text))


def _x_weight(chunk):
    n = 0
    pos = 0
    for m in EMOJI_CLUSTER.finditer(chunk):
        n += _x_plain(chunk[pos:m.start()]) + 2
        pos = m.end()
    return n + _x_plain(chunk[pos:])


def _x_plain(chunk):
    n = 0
    for ch in unicodedata.normalize("NFC", chunk):
        cp = ord(ch)
        if (0 <= cp <= 4351 or 8192 <= cp <= 8205 or 8208 <= cp <= 8223 or 8242 <= cp <= 8247):
            n += 1
        elif unicodedata.category(ch) in ("Mn", "Me") or ch in (VS15, VS16):
            continue
        else:
            n += 2
    return n


def x_weighted_length(text):
    """X: Latin text 1, CJK 2, each emoji or emoji sequence 2, each URL (with or without scheme) 23."""
    total = 0
    pos = 0
    for m in URL.finditer(text):
        total += _x_weight(text[pos:m.start()]) + 23
        pos = m.end()
    return total + _x_weight(text[pos:])


def grapheme_estimate(text):
    """Approximate grapheme count: emoji sequences and flags as one, combining marks not counted."""
    text = EMOJI_CLUSTER.sub("\u25cf", unicodedata.normalize("NFC", text))
    return sum(1 for ch in text if unicodedata.category(ch) not in ("Mn", "Me") and ch not in (VS15, VS16, ZWJ))


def threads_length(text):
    """Threads: characters, with each emoji counted by its UTF-8 byte length."""
    n = 0
    pos = 0
    for m in EMOJI_CLUSTER.finditer(text):
        n += len(text[pos:m.start()]) + len(m.group(0).encode("utf-8"))
        pos = m.end()
    return n + len(text[pos:])


def measure(text, channel):
    if channel == "x":
        return x_weighted_length(text), "weighted characters (links count as 23)"
    if channel == "bluesky":
        return grapheme_estimate(text), "graphemes (estimate)"
    if channel == "threads":
        return threads_length(text), "characters (emoji by bytes)"
    return len(text), "characters"


def parse_vendors(profile_text):
    """Vendor lines under 'Vendor relationships' in the profile: '<vendor>: <type>', up to a blank line or heading."""
    vendors = []
    inside = False
    for line in profile_text.splitlines():
        m = re.match(r"^\s*vendor relationships\s*:?\s*(.*)$", line, re.I)
        if m:
            inside = True
            rest = m.group(1).strip()
            if rest and not rest.startswith("<") and rest.lower() not in NONE_WORDS:
                for part in re.split(r"[;,]", rest):
                    name = part.split(":")[0].strip()
                    if name and name.lower() not in NONE_WORDS:
                        vendors.append(name)
            continue
        if not inside:
            continue
        stripped = line.strip()
        if not stripped or stripped.startswith("#") or stripped.startswith("```") or PROFILE_FIELDS.match(line):
            break
        name = stripped.split(":")[0].strip(" -*\t")
        if name and not name.startswith("<") and name.lower() not in NONE_WORDS:
            vendors.append(name)
    return vendors


def lint(text, channel, field="text", facts=None, vendors=(), today=None):
    facts = facts or load_facts()
    ch_facts = facts["channels"].get(channel, {})
    errors, warnings = [], []
    prose = strip_code(text)                       # style and privacy checks skip code
    paragraphs = [p for p in re.split(r"\n\s*\n", prose) if p.strip()]

    # Length limit for the field (counted on the full text, as the platform does).
    fact = ch_facts.get("%s_max_chars" % field)
    if fact:
        length, unit = measure(text, channel)
        if length > fact["value"]:
            msg = "%s is %d %s; limit %d (%s, verified %s)" % (
                field, length, unit, fact["value"], fact["status"], fact["verified"])
            (errors if fact["status"] in ("official", "secondary") else warnings).append(msg)
        if channel == "bluesky" and field == "text" and len(text.encode("utf-8")) > 3000:
            errors.append("text is %d UTF-8 bytes; Bluesky limit 3000" % len(text.encode("utf-8")))
    elif field != "text":
        warnings.append("no built-in limit for %s on %s; check the composer" % (field, channel))

    # Hashtags (not URL fragments, issue numbers or code).
    tags = HASHTAG.findall(URL.sub(" ", prose))
    hfact = ch_facts.get("hashtags_max")
    if channel in ("reddit", "newsletter") and tags:
        warnings.append("%d hashtag(s); %s does not use hashtags" % (len(tags), channel))
    elif hfact and len(tags) > hfact["value"]:
        msg = "%d hashtags; %s at most %d (%s)" % (
            len(tags), "limit" if channel in HARD_HASHTAG_CAP else "recommended", hfact["value"], hfact["status"])
        (errors if channel in HARD_HASHTAG_CAP else warnings).append(msg)
    lowered = [t.lower() for t in tags]
    if len(set(lowered)) < len(lowered):
        warnings.append("repeated hashtag")

    # Banned phrases (errors).
    for pat in BANNED_PHRASES:
        m = re.search(pat, prose, re.I | re.M)
        if m:
            errors.append("banned phrase: '%s'" % m.group(0).strip())

    # Unicode bold, symbol or emoji bullets, Markdown bold where it does not render, emoji.
    if UNICODE_BOLD.search(prose):
        errors.append("Unicode bold or styled letters (screen readers read them letter by letter)")
    bullet_lines = [i for i, line in enumerate(prose.splitlines(), 1) if SYMBOL_BULLET.match(line)]
    if len(bullet_lines) > 1:
        errors.append("lines %s start with emoji or symbol bullets" % ", ".join(map(str, bullet_lines)))
    elif bullet_lines:
        warnings.append("line %d starts with an emoji or symbol" % bullet_lines[0])
    if channel not in MARKDOWN_CHANNELS and re.search(r"\*\*[^*\n]+\*\*", prose):
        errors.append("Markdown bold in a channel that does not render it")
    emoji = EMOJI_CLUSTER.findall(prose)
    if emoji:
        warnings.append("%d emoji; the default is none unless the author's voice guide uses them" % len(emoji))

    # Personal-data patterns: errors in prose; in code, email, IP and host hits are warnings.
    code = " ".join(m.group(0) for m in FENCED.finditer(text)) + " " + " ".join(
        m.group(0) for m in INLINE_CODE.finditer(FENCED.sub(" ", text)))
    scrubbed = DATES.sub(" ", URL.sub(" ", prose))
    checks = ((EMAIL, "email address", prose, errors), (IBAN, "IBAN", scrubbed, errors),
              (PHONE, "phone number", scrubbed, errors), (IPV4, "IP address", scrubbed, errors),
              (INTERNAL_HOST, "internal host name", prose, errors),
              (EMAIL, "email address in code", code, warnings), (IPV4, "IP address in code", code, warnings),
              (INTERNAL_HOST, "internal host name in code", code, warnings))
    for rx, label, source, bucket in checks:
        for m in rx.finditer(source):
            value = m.group(0)
            if rx is PHONE and len(re.sub(r"\D", "", value)) < 9:
                continue
            if rx is IPV4 and (any(int(o) > 255 for o in value.split(".")) or value.startswith(("0.", "127."))):
                continue
            if rx is EMAIL and value.lower().startswith("git@"):
                continue
            bucket.append("possible %s: '%s' (replace with a placeholder or confirm it is public)" % (label, value))
            break

    # Disclosure: a listed vendor is named but no disclosure appears early.
    window = ch_facts.get("visible_chars_before_more", {}).get("value", 200)
    head = text[:max(window, 125)]
    for vendor in vendors:
        if re.search(r"(?<!\w)%s(?!\w)" % re.escape(vendor), text, re.I):
            if not DISCLOSURE.search(head):
                errors.append("names '%s' (a listed relationship) without a disclosure in the first %d characters"
                              % (vendor, len(head)))
            break

    # Built-in facts age.
    today = today or _dt.date.today()
    try:
        verified = _dt.date(*map(int, facts.get("verified", "").split("-")))
        age = (today - verified).days
        if age > FACTS_MAX_AGE_DAYS:
            warnings.append("built-in facts last verified %s (%d days ago); run the platform check"
                            % (verified.isoformat(), age))
    except (ValueError, TypeError):
        warnings.append("built-in facts have no valid verified date")

    # Judgement aids (warnings).
    for word in FILLER_WORDS:
        m = re.search(r"\b%s\b" % word, prose, re.I)
        if m:
            warnings.append("filler word: '%s'" % m.group(0))
    for pat, label in AI_PATTERNS:
        m = re.search(pat, prose, re.I)
        if m:
            warnings.append("%s: '%s'" % (label, m.group(0).strip()))
    for n, para in enumerate(paragraphs, 1):
        dashes = len(re.findall("[\u2014\u2013]|(?<=\\w) - (?=\\w)", DATES.sub(" ", para)))
        if dashes > 1:
            warnings.append("paragraph %d has %d dashes; ration them (at most one)" % (n, dashes))
    no_images = MD_IMAGE.sub(" ", prose)
    if no_images.count("!") > 1 or re.search(r"!\s*$", no_images.strip()):
        warnings.append("exclamation marks in a professional piece")
    if paragraphs and paragraphs[-1].count("?") > 1:
        warnings.append("more than one question in the closing paragraph")
    sentences = [s for s in re.split(r"(?<=[.!?])\s+|\n+", URL.sub(" ", prose)) if len(s.split()) > 2]
    long_ones = [s for s in sentences if len(s.split()) > 30]
    if long_ones:
        warnings.append("%d sentence(s) over 30 words; first: '%s...'"
                        % (len(long_ones), " ".join(long_ones[0].split()[:8])))
    for pat, right in GLOSSARY.items():
        m = re.search(pat, prose)
        if m:
            warnings.append("spelling: '%s' is usually written %s" % (m.group(0), right))
    us = re.search(r"\b(?:color|behavior|organize|analyze|center)\b", prose, re.I)
    uk = re.search(r"\b(?:colour|behaviour|organise|analyse|centre)\b", prose, re.I)
    if us and uk:
        warnings.append("mixed US and UK spelling ('%s' and '%s')" % (us.group(0), uk.group(0)))

    return {"channel": channel, "field": field, "errors": errors, "warnings": warnings}


def lookalikes(items):
    """Warn when two items open or close the same way, or share most word trigrams."""
    out = []

    def words(s):
        return re.findall(r"[a-z']+", s.lower())

    def grams(s):
        w = words(s)
        return {tuple(w[i:i + 3]) for i in range(len(w) - 2)}

    for i in range(len(items)):
        for j in range(i + 1, len(items)):
            oa, ob = " ".join(words(items[i])[:4]), " ".join(words(items[j])[:4])
            if oa and oa == ob:
                out.append("items %d and %d open the same way ('%s')" % (i + 1, j + 1, oa))
                continue
            ga, gb = grams(items[i]), grams(items[j])
            if ga and gb and len(ga & gb) / float(min(len(ga), len(gb))) > 0.5:
                out.append("items %d and %d share most of their wording" % (i + 1, j + 1))
    closers = {}
    for i, it in enumerate(items, 1):
        tail = " ".join(words(it)[-3:])
        if tail:
            closers.setdefault(tail, []).append(i)
    for tail, idx in closers.items():
        if len(idx) > 1:
            out.append("items %s close the same way ('%s')" % (", ".join(map(str, idx)), tail))
    return out


def main(argv=None):
    for stream in (sys.stdout, sys.stderr):        # Windows consoles default to a legacy code page
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser(description="Lint an author-voice draft.")
    ap.add_argument("--channel", required=True, choices=CHANNELS)
    ap.add_argument("--field", default="text", choices=FIELDS)
    ap.add_argument("--profile", help="profile file with a 'Vendor relationships' block")
    ap.add_argument("--batch", action="store_true", help="file holds several items separated by '---' lines")
    ap.add_argument("--json", action="store_true", help="print JSON")
    ap.add_argument("--facts", default=FACTS_PATH, help=argparse.SUPPRESS)
    ap.add_argument("draft", help="draft file, or '-' for stdin")
    args = ap.parse_args(argv)

    if args.draft == "-":
        text = sys.stdin.read()
    else:
        with open(args.draft, encoding="utf-8") as fh:
            text = fh.read()
    vendors = []
    if args.profile:
        with open(args.profile, encoding="utf-8") as fh:
            vendors = parse_vendors(fh.read())
    facts = load_facts(args.facts)
    items = [t.strip() for t in re.split(r"^\s*---\s*$", text, flags=re.M)] if args.batch else [text.strip()]
    items = [t for t in items if t]
    results = [lint(t, args.channel, args.field, facts, vendors) for t in items]
    batch_warnings = lookalikes(items) if len(items) > 1 else []

    if args.json:
        print(json.dumps({"items": results, "batch_warnings": batch_warnings}, indent=2, ensure_ascii=False))
    else:
        for n, r in enumerate(results, 1):
            label = "item %d" % n if len(results) > 1 else "draft"
            print("%s (%s, %s): %d error(s), %d warning(s)"
                  % (label, r["channel"], r["field"], len(r["errors"]), len(r["warnings"])))
            for e in r["errors"]:
                print("  ERROR   " + e)
            for w in r["warnings"]:
                print("  WARNING " + w)
        for w in batch_warnings:
            print("  WARNING " + w)
    return 1 if any(r["errors"] for r in results) else 0


if __name__ == "__main__":
    sys.exit(main())
