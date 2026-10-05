"""Search vocabulary (genres, roles, places) and simple category / location tagging.

Everything here is plain lists, so you can add or remove items without touching any logic.
"""
import re

GENRES = [
    "hip hop", "rap", "r&b", "trap", "drill", "pop", "rock", "indie", "metal", "punk",
    "country", "folk", "americana", "jazz", "blues", "gospel", "christian", "worship",
    "reggae", "dancehall", "afrobeats", "latin", "reggaeton", "edm", "house", "techno",
    "dubstep", "lo-fi", "electronic", "singer-songwriter", "acoustic", "classical", "soul",
    "funk", "k-pop", "bluegrass", "ambient", "alternative", "emo", "hardcore", "film scoring",
]

ROLES = [
    "musicians", "artists", "producers", "beatmakers", "songwriters", "singers", "rappers",
    "djs", "bands", "vocalists", "audio engineers", "composers", "drummers", "guitarists",
]

# What the group is for (used to build Facebook searches)
INTENTS = [
    "collaboration", "promote your music", "networking", "musicians wanted",
    "gigs and booking", "feedback", "open mic", "music business", "playlist submissions",
    "recording studio",
]

STATES = {
    "Alabama": "AL", "Alaska": "AK", "Arizona": "AZ", "Arkansas": "AR", "California": "CA",
    "Colorado": "CO", "Connecticut": "CT", "Delaware": "DE", "Florida": "FL", "Georgia": "GA",
    "Hawaii": "HI", "Idaho": "ID", "Illinois": "IL", "Indiana": "IN", "Iowa": "IA",
    "Kansas": "KS", "Kentucky": "KY", "Louisiana": "LA", "Maine": "ME", "Maryland": "MD",
    "Massachusetts": "MA", "Michigan": "MI", "Minnesota": "MN", "Mississippi": "MS",
    "Missouri": "MO", "Montana": "MT", "Nebraska": "NE", "Nevada": "NV", "New Hampshire": "NH",
    "New Jersey": "NJ", "New Mexico": "NM", "New York": "NY", "North Carolina": "NC",
    "North Dakota": "ND", "Ohio": "OH", "Oklahoma": "OK", "Oregon": "OR", "Pennsylvania": "PA",
    "Rhode Island": "RI", "South Carolina": "SC", "South Dakota": "SD", "Tennessee": "TN",
    "Texas": "TX", "Utah": "UT", "Vermont": "VT", "Virginia": "VA", "Washington": "WA",
    "West Virginia": "WV", "Wisconsin": "WI", "Wyoming": "WY",
}

CITIES = {  # city -> state abbreviation
    "Los Angeles": "CA", "San Francisco": "CA", "San Diego": "CA", "Sacramento": "CA",
    "Oakland": "CA", "New York": "NY", "Brooklyn": "NY", "Buffalo": "NY", "Atlanta": "GA",
    "Savannah": "GA", "Nashville": "TN", "Memphis": "TN", "Knoxville": "TN", "Austin": "TX",
    "Dallas": "TX", "Houston": "TX", "San Antonio": "TX", "Fort Worth": "TX", "Miami": "FL",
    "Orlando": "FL", "Tampa": "FL", "Jacksonville": "FL", "Chicago": "IL", "Detroit": "MI",
    "Philadelphia": "PA", "Pittsburgh": "PA", "Boston": "MA", "Seattle": "WA", "Portland": "OR",
    "Denver": "CO", "Phoenix": "AZ", "Tucson": "AZ", "Las Vegas": "NV", "Salt Lake City": "UT",
    "Minneapolis": "MN", "Kansas City": "MO", "St. Louis": "MO", "New Orleans": "LA",
    "Baton Rouge": "LA", "Charlotte": "NC", "Raleigh": "NC", "Richmond": "VA", "Baltimore": "MD",
    "Washington DC": "DC", "Cleveland": "OH", "Columbus": "OH", "Cincinnati": "OH",
    "Indianapolis": "IN", "Milwaukee": "WI", "Louisville": "KY", "Birmingham": "AL",
    "Oklahoma City": "OK", "Albuquerque": "NM", "Honolulu": "HI", "Omaha": "NE", "Boise": "ID",
    "Charleston": "SC", "Columbia": "SC", "Jackson": "MS", "Little Rock": "AR", "Tulsa": "OK",
    "Fresno": "CA", "Long Beach": "CA", "Inland Empire": "CA", "Orange County": "CA",
}

COUNTRIES = [
    "UK", "Canada", "Australia", "Germany", "Nigeria", "Ghana", "South Africa", "India",
    "Philippines", "Brazil", "Mexico", "Ireland", "France", "Netherlands", "Sweden", "Kenya",
    "Jamaica", "New Zealand", "Spain", "Italy", "Japan", "Korea", "Indonesia", "Pakistan",
    "Uganda", "Colombia", "Argentina", "Chile", "Poland", "Trinidad",
]

# First rule that matches wins, so put the most specific ones first.
CATEGORY_RULES = [
    ("Producers / Beatmakers", r"beat ?makers?|\bbeats?\b|producers?|production|mixing|mastering|audio engineer|\bdaw\b|ableton|fl studio|logic pro"),
    ("Songwriting", r"songwrit|lyricist|lyrics|song ?writers?"),
    ("DJ / Electronic", r"\bdjs?\b|\bedm\b|electronic|\btechno\b|house music|dubstep|trance|\bdnb\b|drum and bass"),
    ("Hip-Hop / R&B", r"hip[- ]?hop|\brap(pers?)?\b|\br&b\b|\brnb\b|trap|drill|mixtape"),
    ("Country / Folk", r"country|folk|americana|bluegrass"),
    ("Rock / Metal / Punk", r"\brock\b|metal|punk|grunge|emo\b|hardcore"),
    ("Gospel / Christian", r"gospel|christian|worship"),
    ("Jazz / Blues / Soul", r"jazz|blues|\bsoul\b|funk"),
    ("Latin / World", r"latin|reggaeton|afrobeats?|reggae|dancehall|k-?pop|salsa|bachata"),
    ("Classical / Film", r"classical|orchestra|composer|film scor|soundtrack"),
    ("Band Finder", r"musicians? wanted|band (members|finder)|bands? (looking|needing|seeking)|looking for (a )?(band|members)|find (a )?(band|musicians?)|want ads|musicians? seeking"),
    ("Gigs / Booking", r"gigs?\b|booking|venues?|open mic|paid gigs"),
    ("Promotion / Playlists", r"promo(tion)?|playlist|share your music|submit|exposure|radio"),
    ("Collaboration", r"collab"),
    ("Industry / Networking", r"industry|network|business|label|a&r|management|publishing"),
    ("General Music Community", r"music|musician|artist|band|singer"),
]
_CATEGORY_RES = [(c, re.compile(p, re.I)) for c, p in CATEGORY_RULES]


def classify_category(text: str, fallback_text: str = "") -> str:
    """Tag a group from its name (text). The noisier description (fallback_text) is only used when the name says nothing."""
    *specific, catch_all = _CATEGORY_RES
    for category, rx in specific:
        if rx.search(text or ""):
            return category
    if catch_all[1].search(text or ""):
        return catch_all[0]
    for category, rx in specific:
        if rx.search(fallback_text or ""):
            return category
    return catch_all[0] if catch_all[1].search(fallback_text or "") else ""


CITY_ALIASES = {  # alias -> (city, state). Short all-caps aliases are matched case-sensitively.
    "NYC": ("New York", "NY"), "DFW": ("Dallas", "TX"), "ATL": ("Atlanta", "GA"), "ATX": ("Austin", "TX"),
    "DMV": ("Washington DC", "DC"), "Bay Area": ("San Francisco", "CA"), "Twin Cities": ("Minneapolis", "MN"),
    "Philly": ("Philadelphia", "PA"), "Vegas": ("Las Vegas", "NV"), "NOLA": ("New Orleans", "LA"),
    "Inland Empire": ("Inland Empire", "CA"), "Orange County": ("Orange County", "CA"),
}

_STATE_RES = [(re.compile(rf"\b{re.escape(name)}\b", re.I), abbr) for name, abbr in STATES.items()]
_CITY_RES = [(re.compile(rf"\b{re.escape(city)}\b", re.I), city, abbr) for city, abbr in CITIES.items()]
_CITY_RES += [(re.compile(rf"\b{re.escape(a)}\b", 0 if a.isupper() else re.I), city, abbr)
              for a, (city, abbr) in CITY_ALIASES.items()]
_COUNTRY_RES = [(re.compile(rf"\b{re.escape(c)}\b", re.I if len(c) > 2 else 0), c) for c in COUNTRIES]
_ABBR_RX = re.compile(r",\s*([A-Z]{2})\b(?!\w)")
_STATE_ABBRS = set(STATES.values())


def detect_location(text: str) -> str:
    """Best-effort 'City, ST' / 'State' / 'Country' tag from free text. Empty if unknown."""
    text = text or ""
    for rx, city, abbr in _CITY_RES:
        if rx.search(text):
            return f"{city}, {abbr}"
    m = _ABBR_RX.search(text)
    if m and m.group(1) in _STATE_ABBRS:
        return m.group(1)
    for rx, abbr in _STATE_RES:
        if rx.search(text):
            return abbr
    for rx, country in _COUNTRY_RES:
        if rx.search(text):
            return country
    return ""
