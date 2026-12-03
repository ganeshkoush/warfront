// Builds src/data/images.generated.json: Wikimedia Commons files -> verified thumbnail URLs + credit + licence.
// Run: node scripts/build-images.mjs
import fs from 'node:fs';

const UA = 'WarfrontEduBuild/1.0 (educational data pipeline)';
const FILES = {
  'hero-f22': '160411-F-DY859-368_(25916313854).jpg',
  'closing-hornet':
    'US_Navy_040804-N-5781F-146_An_F-A-18F_Super_Hornet_assigned_to_Strike_Fighter_Squadron_One_Zero_Two_(VFA-102)_throttles_up_to_afterburner_prior_to_being_launched_off_the_flight_deck_of_the_aircraft_carrier_USS_Kitty_Hawk_(CV_63.jpg',
  'carrier-night':
    'US_Navy_080711-N-3659B-244_Aircraft_are_readied_for_launch_off_the_bow_catapults_of_the_Nimitz-class_aircraft_carrier_USS_Ronald_Reagan_(CVN_76)_during_night_flight_operations.jpg',
  f35: 'F-35A_flight_(cropped).jpg',
  f22: 'F-22_Raptor_edit1_(cropped).jpg',
  typhoon: 'RAF_Eurofighter_EF-2000_Typhoon_F2_Lofting-1.jpg',
  rafale: 'Rafale_-_RIAT_2009_(3751416421).jpg',
  gripen: 'Saab_JAS_39_Gripen_at_Kaivopuisto_Air_Show,_June_2017_(altered)_copy.jpg',
  su57: 'Sukhoi_Design_Bureau,_054,_Sukhoi_T-50_(Su-57_prototype)_(49581303977).jpg',
  j20: 'J-20_at_CCAS2022_(20220827103424).jpg',
  tejas: 'Tejas_MK1_in_service_for_7_years.jpg',
  superhornet:
    'US_Navy_071203-N-8923M-074_An_F-A-18F_Super_Hornet,_from_the_Red_Rippers_of_Strike_Fighter_Squadron_(VFA)_11,_makes_a_sharp_turn_above_the_flight_deck_aboard_the_Nimitz-class_nuclear-powered_aircraft_carrier_USS_Harry_S._Truman.jpg',
  c130: 'Lockheed_C-130_Hercules.jpg',
  c17: 'C-17_test_sortie.jpg',
  a400m: 'German_Air_Force_Airbus_A400M_(out_cropped).jpg',
  e3: 'E-3_Sentry_Airborne_Warning_and_Control_System_(AWACS)_conducts_a_mission.jpg',
  u2: 'Usaf.u2.750pix.jpg',
  sr71: 'Lockheed_SR-71_Blackbird.jpg',
  ah64: 'AH-64D_Apache_Longbow.jpg',
  uh60: 'National-Guard-UH-60-Black-Hawk-operations-at-Fort-McCoy.jpg',
  ch47: 'CH-47_assigned_to_3rd_General_Support_Aviation_Battalion,_82nd_Combat_Aviation_Brigade.jpg',
  mq9: 'MQ-9_Reaper_UAV_(cropped).jpg',
  rq4: 'Global_Hawk_1.jpg',
  b2: 'RAF_F-35B_integration_flying_training_with_USAF_B-2_30092019_-_4.jpg',
  tb2: 'Bayraktar_TB2_Runway.jpg',
  e2d: 'E-2D_Advanced_Hawkeye_aircraft_conduct_a_test_flight.jpg',
  f117: 'F-117_Nighthawk_Front.jpg',
  ford: 'Bow_view_of_USS_Gerald_R._Ford_(CVN-78)_underway_on_8_April_2017.JPG',
  nimitz: 'USS_Nimitz_in_Victoria_Canada_036.jpg',
  qe: 'HMS_Queen_Elizabeth_and_HMS_Prince_of_Wales_meet_at_sea_for_the_first_time.jpg',
  burke: 'US_Navy_080906-N-1082Z-067_The_guided-missile_destroyer_USS_Roosevelt_(DDG_80)_transits_the_Atlantic_Ocean.jpg',
  type45: 'HMS_Daring-1.jpg',
  fremm: 'Nave_Bergamini_3.JPG',
  virginia: 'US_Navy_040730-N-1234E-002_PCU_Virginia_(SSN_774)_returns_to_the_General_Dynamics_Electric_Boat_shipyard.jpg',
  astute: 'HMS_Ambush_long.jpg',
  wasp: 'USS_Wasp_(LHD-1)_Osprey_2.jpg',
  mistral: 'BPC_Dixmude.jpg',
  dreadnought: 'HMS_Dreadnought_1906_H61017.jpg',
  nautilus: 'USS_Nautilus_SSN-571_-underway.jpg',
  vikrant: 'IAC1_Vikrant_at_Cochin.jpg',
  enterprise: 'USS_Enterprise_(CVN-65)_underway_in_the_Atlantic_Ocean_on_14_June_2004_(040614-N-0119G-020).jpg',
  abrams: 'M1A2_SEP_v3.jpg',
  leopard2: 'Leopard_2_A7V_313_Bad_Frankenhausen_2024.JPG',
  challenger2: 'Challenger_2_Main_Battle_Tank_patrolling_outside_Basra,_Iraq_MOD_45148325.jpg',
  k2: 'U.S.,_ROK_forces_forge_interoperability_with_combined_arms_exercise_-_8_of_8.jpg',
  merkava: 'The_Merkava_IV_Tank_in_the_7th_Armored_Brigade_(15127809574).jpg',
  t90: 'T-90M.jpg',
  bradley: 'US_M2A1_Bradley_deployed_to_Saudi_Arabia_during_Operation_Desert_Shield.jpg',
  cv90: 'Stridsfordon_90_Revinge_2012-2.jpg',
  bmp1: 'BWP-1_Baltops_2016_0283.jpg',
  m113: 'Allied_Spirit_I_150126-A-LO967-001.jpg',
  stryker: 'Stryker_ICV_front_q.jpg',
  boxer: 'DSCN7330-crop_-_Copy.jpg',
  hemtt: 'HEMTT_M1120A4_in_B-kit_configuration.jpg',
  jltv: 'L-ATV_4.jpg',
  wolverine: 'M104_Wolverine.jpg',
  abv: 'Combined_Resolve_III_141024-A-LO967-008.jpg',
  marki: 'British_Mark_I_male_tank_Somme_25_September_1916.jpg',
  chainhome: 'Chain_Home_radar_installation_at_Poling,_Sussex,_1945._CH15173.jpg',
  spy1: 'USS_Antietam-AN-SPY-1_Antenna.JPG',
  gps: 'GPS_Block_IIIA.jpg',
  sputnik: 'Первый_в_мире_искусственный_спутник_Земли.jpg',
  ew: 'BLACK_SKIES_22-_STARCOM_debuts_new_cyber_warfare_exercise_(7426228).jpeg',
  patriot: 'U-s-service-members-stand-by-a-patriot-missile-battery-in-gaziantep-turkey.jpg',
  aegis: 'US_Navy_031109-N-9769P-076_Guided_missile_cruiser_USS_Lake_Champlain_(CG_57)_steams_in_the_Southern_California_operating_area.jpg',
  irondome: 'IDF_Iron_Dome_2021.jpg',
  wgs: 'MC-2941_Wideband_Global_SATCOM_Satellite.png',
  enigma: 'Enigma_(crittografia)_-_Museo_scienza_e_tecnologia_Milano.jpg',
  arpanet: 'Arpanet_logical_map,_march_1977.png',
  colossus: 'Colossus.jpg',
  kadesh: 'Egypt_Abou_Simbel6.jpg',
  trajan: "Trajan's_Column_HD.jpg",
  agincourt: 'Schlacht_von_Azincourt.jpg',
  trebuchet: 'Trebuchet_Castelnaud.jpg',
  bayeux: 'Odo_bayeux_tapestry.png',
  gettysburg: 'Battle_of_Gettysburg,_by_Currier_and_Ives.png',
  maxim: 'Maxim_gun,_Georgian_national_museum.JPG',
  somme: 'Going_over_the_top_01.jpg',
  normandy: 'Into_the_Jaws_of_Death_23-0455M_edit.jpg',
  midway: 'USS_Yorktown_(CV-5)_is_hit_by_a_torpedo_on_4_June_1942.jpg',
  minuteman: 'Minuteman_III_Launch_(6777473).jpg',
  desertstorm: 'USAF_F-16A_F-15C_F-15E_Desert_Storm_edit2.jpg',
  // --- global coverage additions ---
  kf21: 'KF-21_Boramae_First_Production.jpg',
  t50: 'Philippine_Air_Force_FA-50PH.jpg',
  f2: 'Mitsubishi_F-2.jpg',
  jf17: 'Pakistan_Air_Force_Chengdu_JF-17_Gu.jpg',
  c390: 'Embraer_KC-390,_Paris_Air_Show_2019,_Le_Bourget_(SIAE0824).jpg',
  supertucano: 'Embraer_EMB-314_Super_Tucano_Brazilian_Air_Force_1.jpg',
  c2: 'JASDF_C-2_fly_over_at_Miho_Air_Base.jpg',
  p1: 'JMSDF_P-1_(9).jpg',
  us2: 'ShinMaywa_US-2_at_Atsugi.jpg',
  y20: 'PLAAF_Y-20_-_1_(cropped).jpg',
  mi8: 'Mil_Mi-8P,_Baltic_Airlines_(cropped).jpg',
  prachand: 'HAL_Prachand_(ZF_4834).jpg',
  dhruv: 'Indian_air_force_dhruv_helicopter_j4042_arp.jpg',
  rooivalk: 'Rooivalk_in_flight_(cropped).jpg',
  type055: 'PLANS_Nanchang_(DDG-101)_20211021.jpg',
  liaoning: 'Aircraft_Carrier_Liaoning_CV-16.jpg',
  kuznetsov: 'MilitarySportsHoliday2017-02.jpg',
  izumo: 'JS_Izumo（DDH-183）seen_from_the_sky_10-03-2021.jpg',
  sejong: 'ROKS_Sejong_the_Great_(DDG-991),_broadside_view_in_July_2010.jpg',
  kolkata: 'INS_Kolkata_steams_alongside_the_guided-missile_destroyer_USS_Sterett_(DDG_104)_during_Malabar_2020_(cropped).jpg',
  hobart: 'HMAS_Hobart_December_2017.jpg',
  valour: 'SAS_Spioenkop_during_Exercise_IBSAMAR_V_(cropped).JPG',
  kalvari: 'INS_Kalvari_(S21)_at_sea.jpg',
  riachuelo: 'Submarino_Riachuelo_(S40)_(52816921064)_(cropped).jpg',
  type212: '2019-05-02_-_U31-S181_in_der_Eckernförder_Bucht.jpg',
  arjun: 'Arjun_MK1A_field_trials.jpg',
  type99: 'ZTZ-99A_tank_front_20170902.jpg',
  type10: 'Type10MBT.jpg',
  altay: 'Altay_Tank.jpg',
  leclerc: 'Leclerc-openphotonet_PICT6015.JPG',
  t72: 'Alabino05042017-40.jpg',
  alkhalid: 'Al-Khalid_IDEAS_2012.jpg',
  ratel: 'Ratel_90_armyrecognition_South-Africa_008_(cropped).jpg',
  guarani: 'VBTP-MR_Guarani_(7810193370).jpg',
  amv: 'Pansarterrängbil_360_Revinge_2015-7.jpg',
  k9: '2011.2.17_육군6포병여단_k-9,k-55_자주포사격_(7633864346).jpg',
  glonass: 'Glonass-M_-_MAKS2015part8-13.jpg',
  galileo: 'GalileoSatModel.jpg',
  // --- flagship fighter galleries (Tejas, Rafale, Gripen) ---
  'tejas-mk1a': 'Tejas_MK1A_flying_at_Aero_India_2025.jpg',
  'tejas-trainer': 'Tejas_Trainer_62_New_Delhi_Parade.jpg',
  'rafale-takeoff': 'RB005_-_Dassault_Rafale_take_off_-_Indian_Air_Force.jpg',
  'rafale-landing': 'Dassault_Rafale_of_Indian_Air_Force_squadron_101_landing_in_Hasimara.jpg',
  'gripen-takeoff': 'Saab_JAS-39_Gripen_of_the_Czech_Air_Force_taking_off_from_AFB_Čáslav.jpg',
  'gripen-canard': 'Saab_JAS_39_Gripen_Canard.jpg',
  su30mki: 'Darwin_Pitch_Black_2022_5WAL8054_(52336923377).jpg',
  f16: 'F-16_June_2008.jpg',
  j10: 'J-10B_with_PL-10_and_PL-12.jpg',
};

// Photos named in the backend data files (the source of truth for the library): an entry can set
//   "imageCommons": "File_name.jpg"                       → its primary photo (key = the entry's "image")
//   "images": [{ "key": "f16-b", "commons": "File.jpg", "alt": "…" }]   → gallery photos
// so adding a new entry's pictures only means writing those fields and running `npm run data:images`.
// Example: { "slug": "a-10-thunderbolt-ii", "image": "a10", "imageCommons": "A-10_Thunderbolt_II_In-flight-2.jpg" }
{
  const dir = new URL('../backend/data/equipment/', import.meta.url);
  if (fs.existsSync(dir))
    for (const domain of fs.readdirSync(dir))
      for (const f of fs.readdirSync(new URL(`${domain}/`, dir))) {
        const e = JSON.parse(fs.readFileSync(new URL(`${domain}/${f}`, dir), 'utf8'));
        if (e.imageCommons && !FILES[e.image]) FILES[e.image] = e.imageCommons;
        for (const g of e.images ?? []) if (g.commons && !FILES[g.key]) FILES[g.key] = g.commons;
      }
}
const READ = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); // "2 Dec 2026"

const strip = (s) => (s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const clean = (u) => u && u.replace(/\?utm_.*$/, '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const norm = (s) => s.replace(/_/g, ' ');

async function info(files, width) {
  const out = {};
  for (let i = 0; i < files.length; i += 40) {
    const chunk = files.slice(i, i + 40);
    const u =
      `https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=${width}&titles=` +
      encodeURIComponent(chunk.map((f) => 'File:' + f).join('|'));
    let res, text;
    for (let attempt = 1; ; attempt++) {
      // Commons rate-limits bursts: back off and retry a few times before giving up.
      res = await fetch(u, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(60000) }).catch(() => ({ status: 0, text: async () => '' }));
      text = await res.text();
      if (text.startsWith('{') || attempt >= 6) break;
      await sleep(15000 * attempt);
    }
    if (!text.startsWith('{')) throw new Error(`Commons API ${res.status}: ${text.slice(0, 120)}`);
    const r = JSON.parse(text);
    for (const p of Object.values(r.query.pages)) out[norm(p.title.slice(5))] = p.imageinfo?.[0];
    await sleep(1500);
  }
  return out;
}

const files = Object.values(FILES);
const big = await info(files, 1920);
const small = await info(files, 960);
const images = {};
const bad = [];
for (const [id, f] of Object.entries(FILES)) {
  const b = big[norm(f)];
  const s = small[norm(f)];
  if (!b) {
    bad.push(id + ' (missing)');
    continue;
  }
  const m = b.extmetadata || {};
  images[id] = {
    src: clean(b.thumburl || b.url),
    srcSmall: clean(s?.thumburl || b.thumburl || b.url),
    w: b.width,
    h: b.height,
    credit:
      fixCredit(strip(m.Artist?.value).replace(/^Unknown authorUnknown author$/, 'Unknown author')).slice(0, 120) || 'See source page',
    license: strip(m.LicenseShortName?.value) || 'See source page',
    licenseUrl: clean(strip(m.LicenseUrl?.value)) || undefined,
    page: b.descriptionurl,
    file: clean(b.url), // the original upload, for the record (pages use the self-hosted WebP plates)
    title: norm(f).replace(/\.[a-z]+$/i, ''),
    date: strip(m.DateTimeOriginal?.value).slice(0, 40) || undefined,
    read: READ,
  };
}
/** Spelling slips in Commons author fields, corrected so they don't show on our pages. */
function fixCredit(s) {
  return s.replace(/Goverrnment/g, 'Government');
}
for (const [id, im] of Object.entries(images)) {
  for (const u of new Set([im.src, im.srcSmall])) {
    const r = await fetch(u, { method: 'HEAD', headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) }).catch(() => ({ ok: false, status: 'timeout' }));
    if (!r.ok) bad.push(`${id} ${r.status} ${u}`);
    await sleep(120);
  }
}
fs.writeFileSync(new URL('../src/data/images.generated.json', import.meta.url), JSON.stringify(images, null, 1));
console.log('images', Object.keys(images).length, 'bad', bad);
