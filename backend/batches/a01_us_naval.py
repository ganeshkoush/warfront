"""Phase A, batch 1 — United States naval classes (7 entries).

Run from backend/:  .venv/Scripts/python batches/a01_us_naval.py   (then `npm run data:library`)

Each entry's figures were read on 2 Dec 2026 from:
  * an OFFICIAL US Navy source — the Navy fact file (DDG 51, SSN, LHD/LHA), All Hands magazine (CVN classes), or the
    Naval History and Heritage Command's Dictionary of American Naval Fighting Ships (Enterprise, Nautilus), and
  * the Wikipedia article for the class or ship, as an independent second source.
Every numeric spec cites both (`refs`, 0-based positions in `sources`). Where they disagree, the official figure is
the value and the other source's figure is in `note` — never silently one or the other. Figures found in only one source
are left out (no draught for the Ford class, no range for the Burke class, …). Wording is our own.

Safety boundary: public, encyclopaedic level only — no reactor details beyond "nuclear", no homeports beyond a region,
no positions or deployments.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "data" / "equipment" / "naval"
READ = "2 Dec 2026"


def src(label, url, kind):
    return {"label": label, "url": url, "read": READ, "kind": kind}


def spec(label, value, refs, note=None, estimate=False):
    s = {"label": label, "value": value, "refs": refs}
    if note:
        s["note"] = note
    if estimate:
        s["estimate"] = True
    return s


def ship(name, pennant, commissioned=None, fate="active", region=None, note=None, lead=False, flight=None):
    s = {"name": name, "pennant": pennant}
    for k, v in (("fate", fate), ("commissioned", commissioned), ("homeportRegion", region), ("note", note), ("flight", flight)):
        if v:
            s[k] = v
    if lead:
        s["lead"] = True
    return s


USN = {"iso3": "USA", "service": "US Navy", "role": "primary"}
ALL_HANDS = src("All Hands Magazine (US Navy) — Gerald R. Ford (CVN 78): technical specifications, Nimitz and Ford classes", "https://allhands.navy.mil/Features/Ford/", "official")
CVN_FACT = src("US Navy fact file — Aircraft Carriers (CVN), last updated 27 Feb 2025", "https://www.navy.mil/Resources/Fact-Files/Display-FactFiles/Article/2169795/aircraft-carriers-cvn/", "official")

ENTRIES = {}

# ───────────────────────────── Gerald R. Ford class ─────────────────────────────
ENTRIES["gerald-r-ford-class"] = {
    "sources": [ALL_HANDS, CVN_FACT, src("Wikipedia — Gerald R. Ford-class aircraft carrier", "https://en.wikipedia.org/wiki/Gerald_R._Ford-class_aircraft_carrier", "wikipedia")],
    "subcategory": "aircraft-carrier",
    "status": "in-production",
    "enteredService": "22 Jul 2017",
    "builders": ["Huntington Ingalls Industries – Newport News Shipbuilding"],
    "imageAlt": "USS Gerald R. Ford seen from ahead at sea, her flat flight deck and island superstructure clear against the sky.",
    "description": [
        "The Gerald R. Ford class is the US Navy’s newest generation of nuclear-powered aircraft carrier. Its hull is close in size to the Nimitz class it follows, but much of what happens on and below the deck is new: an electromagnetic catapult system and new arresting gear for launching and recovering aircraft, and more automation, which lets the ship run with several hundred fewer crew than a Nimitz-class carrier.",
        "Like the Nimitz class, each ship is designed for a service life of about 50 years with a single refuelling of its reactors at mid-life. The lead ship, USS Gerald R. Ford, was delivered in 2017 to replace USS Enterprise, the first nuclear-powered carrier, which had been inactivated in 2012.",
        "The class is being built one ship at a time at Newport News, Virginia, the only US shipyard that builds nuclear-powered carriers. The second ship, John F. Kennedy, was on sea trials at the time of writing; later ships were under construction or planned.",
    ],
    "specs": [
        spec("Displacement", "c. 101,600 t (c. 100,000 long tons) full load", [0, 2]),
        spec("Length", "332.8 m (1,092 ft)", [0, 2], note="Wikipedia gives 1,092–1,106 ft"),
        spec("Beam", "40.8 m (134 ft) at the waterline; flight deck 78 m (256 ft)", [0, 2]),
        spec("Propulsion", "Two nuclear reactors, four shafts", [0, 2]),
        spec("Speed", "30+ knots (56+ km/h)", [0, 2]),
        spec("Complement", "c. 4,550 including air wing and staff", [0, 2], note="Wikipedia lists 508 officers and 3,789 enlisted"),
        spec("Aircraft carried", "75+", [0, 2]),
        spec("Entered service", "22 Jul 2017 (USS Gerald R. Ford)", [0, 2]),
    ],
    "armamentTypes": ["Evolved Sea Sparrow Missile (ESSM)", "Rolling Airframe Missile (RAM)", "Phalanx close-in weapon system (CIWS)"],
    "sensors": ["AN/SPY-3 multi-function radar (CVN-78)", "AN/SPY-4 volume search radar (CVN-78)", "AN/SPY-6(V)3 Enterprise Air Surveillance Radar (CVN-79 onward)"],
    "operators": [USN],
    "operatorsNote": "Built for and operated only by the US Navy.",
    "milestones": [
        {"date": "14 Nov 2009", "text": "Keel of the lead ship, Gerald R. Ford (CVN-78), laid at Newport News."},
        {"date": "17 Nov 2013", "text": "Gerald R. Ford launched."},
        {"date": "2017", "text": "Gerald R. Ford delivered to the Navy as the replacement for USS Enterprise (CVN-65)."},
        {"date": "22 Jul 2017", "text": "Gerald R. Ford commissioned."},
        {"date": "29 Oct 2019", "text": "Second ship, John F. Kennedy (CVN-79), launched."},
        {"date": "27 Aug 2022", "text": "Keel laid for the third ship, Enterprise (CVN-80)."},
    ],
    "ships": [
        ship("USS Gerald R. Ford", "CVN-78", "22 Jul 2017", "active", lead=True),
        ship("John F. Kennedy", "CVN-79", fate="building", note="Launched 29 Oct 2019; on sea trials, commissioning expected 2027"),
        ship("Enterprise", "CVN-80", fate="building", note="Keel laid 27 Aug 2022"),
        ship("Doris Miller", "CVN-81", fate=None, note="Planned"),
        ship("William J. Clinton", "CVN-82", fate=None, note="Planned"),
        ship("George W. Bush", "CVN-83", fate=None, note="Planned"),
    ],
    "quantities": [{"kind": "number_planned", "value": "10", "asOf": "Dec 2026", "ref": 2}],
    "images": [{"key": "ford-cvn79-trials", "commons": "USS John F. Kennedy (CVN-79) during her first sea trials.jpg",
                "alt": "John F. Kennedy (CVN-79), the second Ford-class carrier, under way on her first sea trials.",
                "matchNote": "Commons title and description identify CVN-79 on sea trials; a Ford-class ship."}],
    "related": ["nimitz-class", "uss-enterprise-cvn-65"],
    "lastVerified": READ,
}

# ───────────────────────────── Nimitz class ─────────────────────────────
ENTRIES["nimitz-class"] = {
    "sources": [ALL_HANDS, CVN_FACT, src("Wikipedia — Nimitz-class aircraft carrier", "https://en.wikipedia.org/wiki/Nimitz-class_aircraft_carrier", "wikipedia")],
    "subcategory": "aircraft-carrier",
    "status": "in-service",
    "enteredService": "3 May 1975",
    "builders": ["Huntington Ingalls Industries – Newport News Shipbuilding"],
    "imageAlt": "USS Nimitz, a large grey aircraft carrier, moored in harbour with aircraft parked on her flight deck.",
    "description": [
        "The ten Nimitz-class carriers, commissioned between 1975 and 2009, have formed the core of the US carrier fleet for half a century. Each carries an air wing of 75 or more aircraft and helicopters and works as the centre of a carrier strike group.",
        "The ships were designed to serve about 50 years, with one long refuelling and overhaul at mid-life. By early 2025 the first six ships had completed that overhaul at Newport News and a seventh was in it. Later ships were built in slightly different sub-classes as the design was updated.",
        "The Nimitz class is being replaced one for one by the Gerald R. Ford class, starting with the oldest ship, USS Nimitz.",
    ],
    "specs": [
        spec("Displacement", "c. 88,000–101,600 t full load", [0, 2], note="All Hands: about 97,000 tons (87,997 metric tons); Wikipedia: over 100,000 long tons"),
        spec("Length", "332.9 m (1,092.2 ft)", [0, 2]),
        spec("Beam", "40.84 m (134 ft) at the waterline; flight deck 76.8 m (252 ft)", [0, 2]),
        spec("Propulsion", "Two nuclear reactors, four shafts", [0, 2]),
        spec("Speed", "30+ knots (56+ km/h)", [0, 2]),
        spec("Complement", "c. 5,500 including air wing and staff", [0, 2], note="Wikipedia: 5,000–5,200 including air wing"),
        spec("Aircraft carried", "75+", [0, 2], note="Wikipedia: up to 90 aircraft and helicopters"),
        spec("Entered service", "3 May 1975 (USS Nimitz)", [0, 2]),
        spec("Ships", "10 (CVN-68 to CVN-77)", [0, 2]),
    ],
    "armamentTypes": ["NATO Sea Sparrow / Evolved Sea Sparrow Missile", "Rolling Airframe Missile (RAM)", "Phalanx close-in weapon system (CIWS)"],
    "operators": [USN],
    "operatorsNote": "Built for and operated only by the US Navy.",
    "variants": [
        {"name": "Nimitz sub-class", "years": "1975–1982", "note": "The first three ships, CVN-68 to CVN-70."},
        {"name": "Theodore Roosevelt sub-class", "years": "1986–1998", "note": "CVN-71 to CVN-75, built to an updated design."},
        {"name": "Ronald Reagan sub-class", "years": "2003–2009", "note": "The last two ships, CVN-76 and CVN-77, with further design changes."},
    ],
    "milestones": [
        {"date": "22 Jun 1968", "text": "Keel of USS Nimitz laid at Newport News."},
        {"date": "3 May 1975", "text": "USS Nimitz commissioned."},
        {"date": "10 Jan 2009", "text": "USS George H. W. Bush, the tenth and last ship, commissioned."},
        {"date": "Feb 2025", "text": "Six ships (CVN-68 to CVN-73) had completed their mid-life refuelling overhaul; John C. Stennis was in hers."},
    ],
    "ships": [
        ship("USS Nimitz", "CVN-68", "3 May 1975", region="US Pacific coast", lead=True),
        ship("USS Dwight D. Eisenhower", "CVN-69", "18 Oct 1977", region="US Atlantic coast"),
        ship("USS Carl Vinson", "CVN-70", "13 Mar 1982", region="US Pacific coast"),
        ship("USS Theodore Roosevelt", "CVN-71", "25 Oct 1986", region="US Pacific coast"),
        ship("USS Abraham Lincoln", "CVN-72", "11 Nov 1989", region="US Pacific coast"),
        ship("USS George Washington", "CVN-73", "4 Jul 1992", region="Japan"),
        ship("USS John C. Stennis", "CVN-74", "9 Dec 1995", region="US Atlantic coast", note="In refuelling and complex overhaul"),
        ship("USS Harry S. Truman", "CVN-75", "25 Jul 1998", region="US Atlantic coast", note="In refuelling and complex overhaul from 2026"),
        ship("USS Ronald Reagan", "CVN-76", "12 Jul 2003", region="US Pacific coast"),
        ship("USS George H. W. Bush", "CVN-77", "10 Jan 2009", region="US Atlantic coast"),
    ],
    "quantities": [{"kind": "number_built", "value": "10", "asOf": "2009", "ref": 0}],
    "images": [{"key": "nimitz-reagan", "commons": "USS Ronald Reagan is underway off the island of Iwo To. (21842614836).jpg",
                "alt": "USS Ronald Reagan, a Nimitz-class carrier, under way at sea off a small island.",
                "matchNote": "Commons title names USS Ronald Reagan (CVN-76), a Nimitz-class ship."}],
    "related": ["gerald-r-ford-class", "uss-enterprise-cvn-65"],
    "lastVerified": READ,
}

# ───────────────────────────── USS Enterprise (CVN-65) ─────────────────────────────
DANFS_E1 = src("NHHC — Dictionary of American Naval Fighting Ships: Enterprise VIII (CVAN-65), 1961–1965", "https://www.history.navy.mil/research/histories/ship-histories/danfs/e/enterprise-cvan-65-viii-1961-1965.html", "official")
DANFS_E2 = src("NHHC — Dictionary of American Naval Fighting Ships: Enterprise VIII (CVAN-65), 1966–1970", "https://www.history.navy.mil/research/histories/ship-histories/danfs/e/enterprise-cvan-65-viii-1966-1970.html", "official")
ENTRIES["uss-enterprise-cvn-65"] = {
    "sources": [DANFS_E1, DANFS_E2, CVN_FACT, src("Wikipedia — USS Enterprise (CVN-65)", "https://en.wikipedia.org/wiki/USS_Enterprise_(CVN-65)", "wikipedia")],
    "subcategory": "aircraft-carrier",
    "status": "retired",
    "enteredService": "25 Nov 1961",
    "retired": "3 Feb 2017",
    "builders": ["Newport News Shipbuilding"],
    "imageAlt": "USS Enterprise (CVN-65) under way in the Atlantic in 2004, seen from the side with aircraft on deck.",
    "description": [
        "USS Enterprise was the world’s first nuclear-powered aircraft carrier. Laid down at Newport News in 1958 and commissioned in November 1961, she exceeded expectations on her first trials: according to the Navy’s official history, her reactors produced so much power that she out-ran her destroyer escort.",
        "She was the only ship of her class: five sister ships were planned but cancelled, and the Navy went on to build the Nimitz class instead. Enterprise served for just over half a century, including combat cruises off Vietnam in the second half of the 1960s.",
        "She was inactivated in 2012 and formally decommissioned in 2017. Her role in the fleet passed to USS Gerald R. Ford, and her name to a new Ford-class carrier, CVN-80.",
    ],
    "specs": [
        spec("Displacement", "85,600 tons full load (1960s)", [1, 3], note="Wikipedia gives 93,284 long tons full load later in her career"),
        spec("Length", "335.6 m (1,101 ft)", [1, 3], note="Wikipedia: 1,088 ft as built, 1,123 ft after refits"),
        spec("Beam", "40.5 m (133 ft); extreme width 76.8 m (252 ft)", [1, 3], note="Wikipedia: 132.8 ft waterline, 257.2 ft extreme"),
        spec("Draught", "10.7 m (35 ft)", [1, 3], note="Wikipedia: 39 ft"),
        spec("Propulsion", "Nuclear reactors and steam turbines, four shafts", [3]),
        spec("Speed", "30+ knots (56+ km/h)", [1, 3], note="Wikipedia: 33.6 knots"),
        spec("Complement", "4,600 (1960s)", [1, 3], note="Wikipedia: up to 5,828 including air wing"),
        spec("Entered service", "25 Nov 1961", [0, 3]),
    ],
    "armamentTypes": ["NATO Sea Sparrow launchers", "Phalanx close-in weapon system (CIWS)", "Rolling Airframe Missile (RAM) — later career"],
    "operators": [{"iso3": "USA", "service": "US Navy", "role": "former", "years": "1961–2017"}],
    "operatorsNote": "Operated only by the US Navy.",
    "milestones": [
        {"date": "4 Feb 1958", "text": "Laid down at Newport News, Virginia, as the world’s first nuclear-powered aircraft carrier."},
        {"date": "24 Sep 1960", "text": "Launched."},
        {"date": "25 Nov 1961", "text": "Commissioned."},
        {"date": "1966", "text": "Combat cruises off Vietnam continue through the late 1960s."},
        {"date": "2012", "text": "Inactivated after more than 50 years of service."},
        {"date": "3 Feb 2017", "text": "Formally decommissioned."},
    ],
    "ships": [ship("USS Enterprise", "CVN-65", "25 Nov 1961", "decommissioned", lead=True, note="Only ship of her class; five sisters were cancelled")],
    "images": [{"key": "enterprise-1962", "commons": "A-5As USS Enterprise CVAN-65 1962.jpg",
                "alt": "Early jet aircraft parked on the flight deck of USS Enterprise in 1962.",
                "matchNote": "Commons title identifies USS Enterprise (CVAN-65), 1962."}],
    "related": ["nimitz-class", "gerald-r-ford-class"],
    "lastVerified": READ,
}

# ───────────────────────────── Arleigh Burke class ─────────────────────────────
DDG_FACT = src("US Navy fact file — Destroyers (DDG 51), last updated 7 Jul 2026", "https://www.navy.mil/Resources/Fact-Files/Display-FactFiles/Article/2169871/destroyers-ddg-51/", "official")
REG = {"Rota, Spain": "Spain (forward-deployed)", "Yokosuka, Japan": "Japan", "Everett, WA": "US Pacific coast", "San Diego, CA": "US Pacific coast",
       "Pearl Harbor, HI": "Hawaii", "Norfolk, VA": "US Atlantic coast", "Mayport, FL": "US Atlantic coast"}
DDG = """51 Arleigh Burke|Rota, Spain;52 Barry|Everett, WA;53 John Paul Jones|Everett, WA;54 Curtis Wilbur|San Diego, CA;55 Stout|Norfolk, VA;56 John S McCain|Everett, WA;57 Mitscher|Norfolk, VA;58 Laboon|Norfolk, VA;59 Russell|San Diego, CA;60 Paul Hamilton|San Diego, CA;61 Ramage|Norfolk, VA;62 Fitzgerald|San Diego, CA;63 Stethem|San Diego, CA;64 Carney|Mayport, FL;65 Benfold|Yokosuka, Japan;66 Gonzalez|Norfolk, VA;67 Cole|Norfolk, VA;68 The Sullivans|Mayport, FL;69 Milius|Yokosuka, Japan;70 Hopper|Pearl Harbor, HI;71 Ross|Norfolk, VA;72 Mahan|Norfolk, VA;73 Decatur|Pearl Harbor, HI;74 McFaul|Norfolk, VA;75 Donald Cook|Mayport, FL;76 Higgins|Yokosuka, Japan;77 O'Kane|San Diego, CA;78 Porter|Norfolk, VA;79 Oscar Austin|Norfolk, VA;80 Roosevelt|Rota, Spain;81 Winston S Churchill|Mayport, FL;82 Lassen|Mayport, FL;83 Howard|Yokosuka, Japan;84 Bulkeley|Norfolk, VA;85 McCampbell|Yokosuka, Japan;86 Shoup|Yokosuka, Japan;87 Mason|Mayport, FL;88 Preble|San Diego, CA;89 Mustin|San Diego, CA;90 Chafee|Pearl Harbor, HI;91 Pinckney|San Diego, CA;92 Momsen|San Diego, CA;93 Chung-Hoon|Pearl Harbor, HI;94 Nitze|Norfolk, VA;95 James E Williams|Norfolk, VA;96 Bainbridge|Norfolk, VA;97 Halsey|San Diego, CA;98 Forrest Sherman|Norfolk, VA;99 Farragut|Mayport, FL;100 Kidd|Everett, WA;101 Gridley|Everett, WA;102 Sampson|Everett, WA;103 Truxtun|Norfolk, VA;104 Sterett|San Diego, CA;105 Dewey|Yokosuka, Japan;106 Stockdale|San Diego, CA;107 Gravely|Norfolk, VA;108 Wayne E. Meyer|Pearl Harbor, HI;109 Jason Dunham|Mayport, FL;110 William P. Lawrence|Pearl Harbor, HI;111 Spruance|San Diego, CA;112 Michael Murphy|Pearl Harbor, HI;113 John Finn|Yokosuka, Japan;114 Ralph Johnson|Yokosuka, Japan;115 Rafael Peralta|Yokosuka, Japan;116 Thomas Hudner|Mayport, FL;117 Paul Ignatius|Rota, Spain;118 Daniel Inouye|Pearl Harbor, HI;119 Delbert D. Black|Mayport, FL;120 Carl M. Levin|Pearl Harbor, HI;121 Frank E. Petersen, Jr.|Pearl Harbor, HI;123 Lenah H. Sutcliffe Higbee|San Diego, CA;125 Jack H. Lucas|San Diego, CA"""
DDG_BUILDING = "122 John Basilone;124 Harvey C. Barnum, Jr.;126 Louis H. Wilson Jr.;127 Patrick Gallagher;128 Ted Stevens;129 Jeremiah Denton;130 William Charette;131 George M. Neal;132 Quentin Walsh;133 Sam Nunn"
DDG_CONTRACT = "134 John E. Kilmer;135 Thad Cochran;136 Richard G Lugar;137 John F. Lehman;138 J. William Middendorf;139 Telesforo Trinidad;140 Thomas G. Kelley;141 Ernest E. Evans;142 Charles J. French;143 Richard J. Danzig;144 Michael G. Mullen;145 Intrepid;146 Robert Kerrey;147 Ray Mabus;148 Kyle Carpenter;149 Robert R. Ingram"


def flight(n: int) -> str:
    if n <= 71:
        return "Flight I"
    if n <= 78:
        return "Flight II"
    if n <= 124 or n == 127:
        return "Flight IIA"
    return "Flight III"


burke_ships = []
for row in DDG.split(";"):
    num, rest = row.split(" ", 1)
    name, port = rest.split("|")
    burke_ships.append(ship(f"USS {name}", f"DDG-{num}", "4 Jul 1991" if num == "51" else None, "active", REG[port], lead=num == "51", flight=flight(int(num))))
for row in DDG_BUILDING.split(";"):
    num, name = row.split(" ", 1)
    burke_ships.append(ship(name, f"DDG-{num}", fate="building", note="Under construction", flight=flight(int(num))))
for row in DDG_CONTRACT.split(";"):
    num, name = row.split(" ", 1)
    burke_ships.append(ship(name, f"DDG-{num}", fate="building", note="Under contract", flight=flight(int(num))))
burke_ships.sort(key=lambda s: int(s["pennant"].split("-")[1]))

ENTRIES["arleigh-burke-class"] = {
    "sources": [DDG_FACT, src("Wikipedia — Arleigh Burke-class destroyer", "https://en.wikipedia.org/wiki/Arleigh_Burke-class_destroyer", "wikipedia")],
    "subcategory": "destroyer",
    "status": "in-production",
    "enteredService": "4 Jul 1991",
    "builders": ["General Dynamics – Bath Iron Works", "Huntington Ingalls Industries – Ingalls Shipbuilding"],
    "imageAlt": "The destroyer USS Roosevelt (DDG 80) under way in the Atlantic, seen from the side.",
    "description": [
        "The Arleigh Burke class is the US Navy’s guided-missile destroyer: the first ship was commissioned in 1991 and new ones are still being built more than three decades later. The ships can fight aircraft, missiles, submarines and surface ships, and those with later Aegis software are equipped for ballistic-missile defence.",
        "At the centre of each ship is the Aegis Weapon System — a multi-function phased-array radar linked to vertical missile launchers — which had been proven on Kidd-class destroyers and installed on the larger Ticonderoga-class cruisers. The hull was all-new, but much of the propulsion machinery came from the earlier Spruance class.",
        "The class has been built in four versions, called flights. Flight IIA added the ability to carry two helicopters, and Flight III is built around the much more capable AN/SPY-6 radar. Older ships are being modernised so that new and in-service ships stay as common as possible.",
    ],
    "specs": [
        spec("Displacement", "8,360–9,860 t (8,230–9,700 long tons)", [0, 1], note="Varies by flight; Wikipedia: 8,300 long tons (Flight I) to 9,700 long tons (Flight III) full load"),
        spec("Length", "153.92 m (505 ft) Flights I–II; 155.29 m (509 ft 6 in) Flights IIA–III", [0, 1]),
        spec("Beam", "18 m (59 ft)", [0, 1], note="Wikipedia: 66 ft (20.1 m) — probably measured at a different point"),
        spec("Propulsion", "Four General Electric LM2500 gas turbines, two shafts, 100,000 shp total", [0, 1], note="Wikipedia: 105,000 bhp total"),
        spec("Speed", "30+ knots (56+ km/h)", [0, 1], note="Wikipedia: in excess of 31 knots"),
        spec("Complement", "329 (Flight IIA); 359 (Flight III)", [0, 1], note="Wikipedia: 23 officers and 300 enlisted (Flight IIA)"),
        spec("Aircraft carried", "Up to two MH-60R helicopters (Flights IIA and III)", [0, 1]),
        spec("Combat system", "Aegis Weapon System", [0, 1]),
        spec("Entered service", "4 Jul 1991 (USS Arleigh Burke)", [0, 1]),
        spec("Ships", "74 delivered; 25 more under construction or on contract", [0, 1], note="As of Jul 2026 (Navy). Wikipedia: 77 completed"),
    ],
    "armamentTypes": ["Mk 41 Vertical Launching System", "Standard Missile family", "Evolved Sea Sparrow Missile (ESSM)", "Tomahawk cruise missile",
                      "Vertical Launch ASROC (VLA)", "Mk 46 torpedoes (two triple tube mounts)", "5-inch Mk 45 gun", "Phalanx close-in weapon system (CIWS)"],
    "sensors": ["Aegis multi-function phased-array radar (Flights I–IIA)", "AN/SPY-6(V)1 Air and Missile Defense Radar (Flight III)"],
    "operators": [USN],
    "operatorsNote": "Operated only by the US Navy; related Aegis destroyers built abroad are separate classes.",
    "variants": [
        {"name": "Flight I", "years": "DDG-51 to 71", "note": "The original design."},
        {"name": "Flight II", "years": "DDG-72 to 78", "note": "Improvements to the original design."},
        {"name": "Flight IIA", "years": "DDG-79 to 124, 127", "note": "Adds a hangar and support for two MH-60R helicopters."},
        {"name": "Flight III", "years": "DDG-125, 126, 128 onward", "note": "Built around the AN/SPY-6(V)1 radar, able to handle air defence and ballistic-missile defence at the same time."},
    ],
    "milestones": [
        {"date": "4 Jul 1991", "text": "USS Arleigh Burke (DDG-51) commissioned."},
        {"date": "Jul 2026", "text": "74 ships delivered, with 25 more under construction or on contract."},
    ],
    "ships": burke_ships,
    "quantities": [{"kind": "number_built", "value": "74 delivered", "asOf": "Jul 2026", "ref": 0}, {"kind": "number_planned", "value": "99 named or on contract", "asOf": "Jul 2026", "ref": 0}],
    "images": [{"key": "burke-flight3", "commons": "DDG-125 acceptance trials.jpg",
                "alt": "The Flight III destroyer Jack H. Lucas (DDG-125) under way during acceptance trials.",
                "matchNote": "Commons title identifies DDG-125, the first Flight III Arleigh Burke-class ship."}],
    "related": ["type-45-destroyer"],
    "lastVerified": READ,
}

# ───────────────────────────── Virginia class ─────────────────────────────
SSN_FACT = src("US Navy fact file — Attack Submarines (SSN), last updated 24 Nov 2025", "https://www.navy.mil/Resources/Fact-Files/Display-FactFiles/article/2169558/attack-submarines-ssn/", "official")
SSN_ACTIVE = """774 Virginia|Groton, Connecticut;775 Texas|Groton, Connecticut;776 Hawaii|Pearl Harbor, Hawaii;777 North Carolina|Pearl Harbor, Hawaii;778 New Hampshire|Norfolk, Virginia;779 New Mexico|Norfolk, Virginia;780 Missouri|Pearl Harbor, Hawaii;781 California|Groton, Connecticut;782 Mississippi|Pearl Harbor, Hawaii;783 Minnesota|Guam;784 North Dakota|Groton, Connecticut;785 John Warner|Norfolk, Virginia;786 Illinois|Pearl Harbor, Hawaii;787 Washington|Portsmouth, New Hampshire;788 Colorado|Pearl Harbor, Hawaii;789 Indiana|Pearl Harbor, Hawaii;790 South Dakota|Groton, Connecticut;791 Delaware|Groton, Connecticut;792 Vermont|Pearl Harbor, Hawaii;793 Oregon|Norfolk, Virginia;794 Montana|Pearl Harbor, Hawaii;795 Hyman G. Rickover|Groton, Connecticut;796 New Jersey|Norfolk, Virginia;797 Iowa|Groton, Connecticut"""
SSN_REG = {"Groton, Connecticut": "US Atlantic coast", "Norfolk, Virginia": "US Atlantic coast", "Portsmouth, New Hampshire": "US Atlantic coast", "Pearl Harbor, Hawaii": "Hawaii", "Guam": "Guam"}
SSN_BUILD = [("798", "Massachusetts", "Christened 6 May 2023"), ("799", "Idaho", "Christened 16 Mar 2024"), ("800", "Arkansas", "Christened 7 Dec 2024"), ("801", "Utah", "Christened 25 Oct 2025"),
             ("802", "Oklahoma", "Keel laid 2 Aug 2023"), ("803", "Arizona", "Keel laid 7 Dec 2022"), ("804", "Barb", "Under construction"), ("805", "Tang", "Keel laid 17 Aug 2023"),
             ("806", "Wahoo", "Under construction"), ("807", "Silversides", "Under construction"), ("808", "John H. Dalton", "Under construction"), ("809", "Long Island", "Under construction"),
             ("810", "San Francisco", "Under construction"), ("811", "Miami", "Under construction"), ("812", "Baltimore", "Under contract"), ("813", "Atlanta", "Under construction")]
va_ships = [ship(f"USS {r.split('|')[0].split(' ', 1)[1]}", f"SSN-{r.split(' ', 1)[0]}", "3 Oct 2004" if r.startswith("774") else None, "active", SSN_REG[r.split("|")[1]], lead=r.startswith("774"))
            for r in SSN_ACTIVE.split(";")]
va_ships += [ship(n, f"SSN-{p}", fate="building", note=w) for p, n, w in SSN_BUILD]

ENTRIES["virginia-class"] = {
    "sources": [SSN_FACT, src("Wikipedia — Virginia-class submarine", "https://en.wikipedia.org/wiki/Virginia-class_submarine", "wikipedia")],
    "subcategory": "submarine-SSN",
    "status": "in-production",
    "enteredService": "3 Oct 2004",
    "builders": ["General Dynamics Electric Boat", "HII – Newport News Shipbuilding"],
    "imageAlt": "The submarine Virginia (SSN 774) on the surface returning to the Electric Boat shipyard, with only her fin and upper hull visible.",
    "description": [
        "The Virginia class is the US Navy’s current nuclear-powered attack submarine, built jointly by two shipyards since the early 2000s and steadily replacing the older Los Angeles class. Attack submarines hunt other submarines and surface ships, gather intelligence, support special forces and can strike targets ashore with cruise missiles.",
        "The design breaks with tradition in several places: the periscopes are replaced by two photonics masts carrying digital cameras, which let the control room move down a deck, and a reconfigurable torpedo room can carry special-forces teams and their equipment. Modular construction and commercial components are meant to let the boats take new systems throughout their lives.",
        "The class is built in blocks. Block III redesigned the bow with a large water-backed sonar array and two large payload tubes in place of twelve smaller missile tubes; Block V adds the Virginia Payload Module, a new hull section with four more large tubes, making those boats markedly longer.",
    ],
    "specs": [
        spec("Displacement", "c. 7,925 t (c. 7,800 tons) submerged; 10,364 t (10,200 tons) with Virginia Payload Module", [0, 1], note="Wikipedia: 7,900 t (Blocks I–IV), 10,200 t (Block V)"),
        spec("Length", "114.8 m (377 ft); 140.5 m (461 ft) with Virginia Payload Module", [0, 1], note="Wikipedia: 460 ft for Block V"),
        spec("Beam", "10.36 m (34 ft)", [0, 1]),
        spec("Propulsion", "One nuclear reactor, one shaft", [0, 1]),
        spec("Speed", "25+ knots (46.3+ km/h)", [0, 1]),
        spec("Complement", "145 (17 officers, 128 enlisted)", [0, 1], note="Wikipedia: 135 (15 officers, 120 enlisted)"),
        spec("Entered service", "3 Oct 2004 (USS Virginia)", [0, 1]),
        spec("Ships", "24 commissioned; 16 more christened, under construction or on contract", [0, 1], note="As of Nov 2025 (Navy). Wikipedia: 26 completed"),
    ],
    "armamentTypes": ["Tomahawk cruise missiles", "12 vertical launch tubes (SSN-774 to 783)", "Two Virginia Payload Tubes (SSN-784 onward)",
                      "Four more payload tubes in the Virginia Payload Module (SSN-803 onward)", "Mk 48 ADCAP torpedoes, four torpedo tubes"],
    "sensors": ["Large Aperture Bow sonar array (Block III onward)", "Two photonics masts in place of periscopes"],
    "operators": [USN],
    "operatorsNote": "Operated by the US Navy. Australia plans to acquire Virginia-class boats under the AUKUS arrangement (Wikipedia); none had been transferred when this entry was verified.",
    "variants": [
        {"name": "Blocks I–II", "note": "The first ten boats (SSN-774 to 783), with twelve vertical missile tubes."},
        {"name": "Block III", "note": "Bow redesigned — a water-backed Large Aperture Bow array and two large Virginia Payload Tubes in place of twelve smaller tubes — to cut cost."},
        {"name": "Block V", "note": "Ten boats ordered 2019–2025 (SSN-802 to 811); from SSN-803 they add the Virginia Payload Module amidships."},
        {"name": "Blocks VI and VII", "note": "Future blocks building on Block V."},
    ],
    "milestones": [
        {"date": "3 Oct 2004", "text": "Lead boat USS Virginia (SSN-774) commissioned."},
        {"date": "Nov 2025", "text": "24 boats commissioned; the Navy describes the class as replacing the Los Angeles class as those boats retire."},
    ],
    "ships": va_ships,
    "quantities": [{"kind": "number_built", "value": "24 commissioned", "asOf": "Nov 2025", "ref": 0}],
    "images": [{"key": "virginia-minnesota", "commons": "PCU Minnesota conducts sea trials. (9018283272).jpg",
                "alt": "The Virginia-class submarine Minnesota on the surface during sea trials.",
                "matchNote": "Commons title identifies Pre-Commissioning Unit Minnesota (SSN-783), a Virginia-class boat."}],
    "related": ["uss-nautilus-ssn-571", "astute-class"],
    "lastVerified": READ,
}

# ───────────────────────────── USS Nautilus (SSN-571) ─────────────────────────────
DANFS_N = src("NHHC — Dictionary of American Naval Fighting Ships: Nautilus IV (SSN-571)", "https://www.history.navy.mil/research/histories/ship-histories/danfs/n/nautilus-ssn-571-iv.html", "official")
ENTRIES["uss-nautilus-ssn-571"] = {
    "sources": [DANFS_N, src("Wikipedia — USS Nautilus (SSN-571)", "https://en.wikipedia.org/wiki/USS_Nautilus_(SSN-571)", "wikipedia")],
    "subcategory": "submarine-SSN",
    "status": "museum",
    "enteredService": "30 Sep 1954",
    "retired": "3 Mar 1980",
    "builders": ["General Dynamics Electric Boat, Groton, Connecticut"],
    "imageAlt": "USS Nautilus on the surface, her long dark hull and sail visible above the water.",
    "description": [
        "USS Nautilus was the world’s first nuclear-powered submarine. Laid down at Groton, Connecticut, in 1952 and commissioned in September 1954, she first got under way on nuclear power on 17 January 1955.",
        "Her reactor needed no air, so unlike the diesel-electric submarines before her she did not have to surface or snorkel to recharge batteries. In August 1958 she crossed beneath the Arctic ice and became the first ship to reach the geographic North Pole.",
        "Nautilus was decommissioned in 1980, named a National Historic Landmark in 1982 and is now preserved as a museum ship at Groton.",
    ],
    "specs": [
        spec("Displacement", "3,533 tons surfaced; 4,092 tons submerged", [0, 1]),
        spec("Length", "98.7 m (323 ft 9 in)", [0, 1], note="Wikipedia: 320 ft"),
        spec("Beam", "8.4 m (27 ft 8 in)", [0, 1], note="Wikipedia: 28 ft"),
        spec("Draught", "6.7 m (22 ft)", [0, 1], note="Wikipedia: 26 ft"),
        spec("Propulsion", "Nuclear reactor, geared steam turbines, two shafts", [1]),
        spec("Speed", "22 knots (41 km/h) surfaced; 20+ knots (37+ km/h) submerged", [0, 1], note="Wikipedia: 23 knots"),
        spec("Complement", "105", [0, 1]),
        spec("Entered service", "30 Sep 1954", [0, 1]),
    ],
    "armamentTypes": ["Six torpedo tubes"],
    "operators": [{"iso3": "USA", "service": "US Navy", "role": "former", "years": "1954–1980"}],
    "operatorsNote": "Operated only by the US Navy.",
    "milestones": [
        {"date": "14 Jun 1952", "text": "Laid down at Groton, Connecticut."},
        {"date": "21 Jan 1954", "text": "Launched."},
        {"date": "30 Sep 1954", "text": "Commissioned."},
        {"date": "17 Jan 1955", "text": "First got under way on nuclear power."},
        {"date": "3 Aug 1958", "text": "Became the first ship to reach the geographic North Pole, travelling under the Arctic ice."},
        {"date": "3 Mar 1980", "text": "Decommissioned at Mare Island."},
        {"date": "20 May 1982", "text": "Designated a National Historic Landmark."},
    ],
    "ships": [ship("USS Nautilus", "SSN-571", "30 Sep 1954", "museum", lead=True, note="Museum ship at Groton, Connecticut")],
    "images": [{"key": "nautilus-1985", "commons": "USS Nautilus (SSN-571) being towed to Groton in May 1985.jpeg",
                "alt": "The decommissioned Nautilus being towed to Groton in May 1985 to become a museum ship.",
                "matchNote": "Commons title identifies USS Nautilus (SSN-571) under tow to Groton, May 1985."}],
    "related": ["virginia-class"],
    "lastVerified": READ,
}

# ───────────────────────────── Wasp class ─────────────────────────────
LHD_FACT = src("US Navy fact file — Amphibious Assault Ships (LHD/LHA(R)), last updated 21 Oct 2026", "https://www.navy.mil/Resources/Fact-Files/Display-FactFiles/Article/2169814/amphibious-assault-ships-lhdlhar/", "official")
ENTRIES["wasp-class"] = {
    "sources": [LHD_FACT, src("Wikipedia — Wasp-class amphibious assault ship", "https://en.wikipedia.org/wiki/Wasp-class_amphibious_assault_ship", "wikipedia")],
    "subcategory": "amphibious",
    "status": "in-service",
    "enteredService": "29 Jul 1989",
    "builders": ["Ingalls Shipbuilding, Pascagoula, Mississippi"],
    "imageAlt": "USS Wasp (LHD-1) with an MV-22 Osprey tiltrotor on her flight deck.",
    "description": [
        "The Wasp-class amphibious assault ships look like small aircraft carriers. They carry a US Marine Corps landing force of more than 1,600 troops and move them ashore two ways: by helicopter and tiltrotor from the flight deck, and by landing craft — including air-cushion craft — from a floodable well deck in the stern.",
        "Their aircraft mix changes with the mission. It can include transport and attack helicopters, MV-22 Osprey tiltrotors and short take-off, vertical-landing jets — first the AV-8B Harrier and now the F-35B. The ships have taken part in combat operations, and in humanitarian relief such as the response to Hurricane Katrina.",
        "Eight ships were built at Ingalls Shipbuilding between the late 1980s and 2009. The last, Makin Island, replaced steam boilers with gas turbines. One ship, Bonhomme Richard, was decommissioned in 2021. The America class, designed to carry F-35Bs and Ospreys, follows the Wasp class.",
    ],
    "specs": [
        spec("Displacement", "41,006–42,442 t (40,358–41,772 tons) full load", [0, 1], note="Varies by ship group; Wikipedia: 41,150 t full load"),
        spec("Length", "253.2 m (844 ft)", [0, 1], note="Wikipedia: 257 m"),
        spec("Beam", "31.8 m (106 ft)", [0, 1]),
        spec("Propulsion", "LHD 1–7: two boilers, two geared steam turbines, two shafts, 70,000 bhp; LHD 8: two gas turbines, two shafts, 70,000 shp", [0, 1]),
        spec("Speed", "20+ knots (37+ km/h)", [0, 1], note="Wikipedia: 22 knots"),
        spec("Complement", "Ship's company 1,070 (66 officers, 1,004 enlisted); Marine detachment 1,687 (+184 surge)", [0, 1]),
        spec("Aircraft carried", "A mix of helicopters, MV-22 Osprey tiltrotors and AV-8B Harrier or F-35B jets", [0, 1]),
        spec("Entered service", "29 Jul 1989 (USS Wasp)", [0, 1]),
        spec("Ships", "8 built; 7 in service", [0, 1]),
    ],
    "armamentTypes": ["Rolling Airframe Missile (RAM) launchers", "NATO Sea Sparrow launchers", "Phalanx close-in weapon system (CIWS)", "25 mm Mk 38 guns", ".50 calibre machine guns"],
    "sensors": ["AN/SPS-48 3-D air search radar", "AN/SPS-49 2-D air search radar", "AN/SPS-67 surface search radar", "AN/SPN-43 and AN/SPN-35 air traffic control radars"],
    "operators": [USN],
    "operatorsNote": "Operated only by the US Navy, carrying US Marine Corps forces.",
    "milestones": [
        {"date": "30 May 1985", "text": "Keel of USS Wasp laid."},
        {"date": "29 Jul 1989", "text": "USS Wasp commissioned at Norfolk, Virginia."},
        {"date": "24 Oct 2009", "text": "Makin Island (LHD-8), the eighth and last ship, commissioned — the first US Navy amphibious assault ship with gas turbines instead of steam boilers."},
        {"date": "15 Apr 2021", "text": "Bonhomme Richard (LHD-6) decommissioned."},
    ],
    "ships": [
        ship("USS Wasp", "LHD-1", "29 Jul 1989", region="US Atlantic coast", lead=True),
        ship("USS Essex", "LHD-2", "17 Oct 1992", region="US Pacific coast"),
        ship("USS Kearsarge", "LHD-3", "16 Oct 1993", region="US Atlantic coast"),
        ship("USS Boxer", "LHD-4", "11 Feb 1995", region="US Pacific coast"),
        ship("USS Bataan", "LHD-5", "20 Sep 1997", region="US Atlantic coast"),
        ship("USS Bonhomme Richard", "LHD-6", "15 Aug 1998", "decommissioned", note="Decommissioned 15 Apr 2021 and scrapped"),
        ship("USS Iwo Jima", "LHD-7", "30 Jun 2001", region="US Atlantic coast"),
        ship("USS Makin Island", "LHD-8", "24 Oct 2009", region="US Pacific coast", note="Gas-turbine propulsion"),
    ],
    "quantities": [{"kind": "number_built", "value": "8", "asOf": "2009", "ref": 1}],
    "images": [{"key": "wasp-f35b", "commons": "F-35B Lightning landing on USS Wasp (LHD-1) 2013.JPG",
                "alt": "An F-35B jet descending vertically to land on the flight deck of USS Wasp in 2013.",
                "matchNote": "Commons title identifies USS Wasp (LHD-1) with an F-35B landing."}],
    "related": ["mistral-class"],
    "lastVerified": READ,
}


# Corrections to the older one-line texts, found while verifying this batch. Each replacement keeps only what the two
# sources above support (e.g. the Virginia commissioning date was wrong: the Navy fact file says 3 Oct 2004).
TEXT_FIXES = {
    "gerald-r-ford-class": {
        "significance": "The Ford class replaced steam catapults with the Electromagnetic Aircraft Launch System (EMALS), introduced Advanced Arresting Gear and a redesigned flight deck, and uses more automation so that it needs several hundred fewer crew than a Nimitz-class carrier.",
    },
    "uss-enterprise-cvn-65": {
        "significance": "Enterprise proved that nuclear power could drive a ship of carrier size. She served for 51 years, from her commissioning in 1961 to her inactivation in 2012.",
    },
    "arleigh-burke-class": {
        "summary": "A large class of guided-missile destroyers built around the Aegis Weapon System and its multi-function phased-array radar.",
        "significance": "Built in successive flights over more than three decades — 74 delivered by July 2026, with more on contract — the class provides the US Navy’s destroyer force for air defence, anti-submarine warfare, anti-surface warfare and land attack.",
    },
    "virginia-class": {
        "milestone": "Lead boat commissioned 3 Oct 2004",
        "significance": "Virginia-class boats replaced traditional periscopes with photonics masts and were designed for modular construction, so new systems can be added through their lives. Australia plans to acquire Virginia-class boats under the AUKUS arrangement.",
    },
    "uss-nautilus-ssn-571": {
        "significance": "On 17 January 1955 Nautilus got under way on nuclear power for the first time. In August 1958 she travelled beneath the Arctic ice to become the first ship to reach the geographic North Pole.",
    },
}


def main() -> None:
    for slug, fix in TEXT_FIXES.items():
        ENTRIES[slug].update(fix)
    for slug, upd in ENTRIES.items():
        path = ROOT / f"{slug}.json"
        e = json.loads(path.read_text(encoding="utf-8"))
        for s in upd.get("specs", []):
            if s.get("asOf") is None:
                s.pop("asOf", None)
        e.update(upd)
        e["origin"] = ["USA"]
        path.write_text(json.dumps(e, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"updated {slug}: {len(upd['specs'])} specs, {len(upd['sources'])} sources, {len(upd.get('ships', []))} ships")


if __name__ == "__main__":
    main()
