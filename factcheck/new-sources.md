# Fact-check results and new sources

Checked 28–29 November 2026 by a fresh Claude session that did not write the content, following
`factcheck/README.md`. Verdicts, evidence (source, quote under 25 words, locator) and corrections are
in `factcheck/claims.json`. Only `status`, `evidence` and `note` were changed there.

## Summary

| Status | Count |
| --- | --- |
| confirmed | 202 |
| wrong | 7 |
| unsupported | 28 |
| **total** | **237** |

The launch gate (`LAUNCH=1 npm test`) will keep failing until the 7 wrong and 28 unsupported claims
are fixed or sourced and checked again.

### Every `wrong` claim and its correction

All seven come from one error. NATO gives **6 May 1955** for West Germany's accession, not 9 May. Two
NATO pages agree: the *Enlargement and Article 10* milestones say "6 May 1955: Accession of the Federal
Republic of Germany". The *NATO member countries* page says the Bonn-Paris conventions "came into
effect on 5 May 1955. The next day, it became NATO's 15th member country". (9 May was the first North
Atlantic Council meeting with West Germany as a member, when its flag was raised.)

| Claim | Correction |
| --- | --- |
| `w1955:headline` | "1955-05-06 — West Germany joins" |
| `w1955:summary` | "The Federal Republic of Germany joined on 6 May 1955, the day after the Paris Agreements ended the Allied occupation of West Germany and allowed it to rearm." |
| `w1955:body` | "…The Paris Agreements entered into force on 5 May 1955, and West Germany joined NATO **the next day**." (It now says "four days later". The rest of the paragraph is confirmed.) |
| `w1955:date-5` | "1955-05-06: West Germany joins NATO" |
| `country-deu:joined` | "Germany joined NATO on 1955-05-06 (wave w1955)." The date comes from `countries.json`/`waves.json`. |
| `wave-w1955` | Wave "West Germany" joined on 1955-05-06. |
| `warsaw-pact:body` | "…was signed in Warsaw **eight days** after West Germany joined NATO." (It now says five days.) Also recommended: in Hungary in 1956 the force used was the Soviet army, not a joint Warsaw Pact force (FRUS 1955–57 XXV doc. 196, and the site's own `warsaw-pact:date-2`). Consider "used against its own members: by Soviet forces in Hungary in 1956… and by Warsaw Pact forces in Czechoslovakia in 1968". |

### The writer's flagged items

- **West Germany's date:** wrong, as above (6 May 1955).
- **Allied states on the 1945 map** (`intro-1945:map-group-allies`): unsupported. 45 of the 46 names
  are the UN's list of signatories and adherents of the 1942 Declaration by United Nations, minus
  India and the Philippines (then dependencies). Argentina is not on that list. It declared war in
  March 1945, but no allowed source for that was retrieved. Also, the label "at war with Germany or
  Japan by May 1945" literally covers Italy, Romania, Bulgaria and Finland too. Suggested label:
  "Signatories of the Declaration by United Nations".
- **"Former Axis partners with armistices"** (`intro-1945:map-group-axis-hatch`): confirmed. The
  armistice dates are Italy (Sept 1943), Romania (12 Sept 1944), Finland (19 Sept 1944), Bulgaria
  (28 Oct 1944) and Hungary (20 Jan 1945). Note: Finland never signed the Tripartite Pact; it was a
  co-belligerent.
- **Hatched-area start dates:** Crimea (18 Mar 2014), South Ossetia (24 Jun 1992, Sochi Agreement),
  Transnistria (21 Jul 1992, Moscow agreement) and Northern Cyprus (16 Aug 1974, UN ceasefire) are
  confirmed. Donetsk (7 Apr 2014) and Luhansk (27 Apr 2014) are unsupported: no allowed source was
  retrieved. Abkhazia (30 Sept 1993) is unsupported: UN documents give 27 Sept (fall of Sukhumi) and
  1 Oct 1993 (last Georgian positions).
- **Soviet-bloc shading dates:**
  - Confirmed: Hungary, Bulgaria and Romania (Soviet-chaired Allied Control Commissions from their
    armistices, until the Pact was dissolved on 1 July 1991); the Soviet Union; East Germany (Soviet
    zone from 1945, GDR from 1949, left the Pact Sept 1990).
  - Unsupported: Poland (no 1945 source retrieved); Czechoslovakia (the State Department dates the
    communist takeover to the February 1948 coup; consider 1948-02-25); Albania (start date unsourced,
    and Albania was in Yugoslavia's orbit until 1948; for the end date, a CIA bulletin of 13 Sept 1968
    says the Assembly approved withdrawal "yesterday", i.e. 12 Sept).

### `unsupported` claims (28): what is missing

| Claim | What is needed |
| --- | --- |
| `intro-1945:map-group-allies` | A source for Argentina, or drop it; reword the label (see above). |
| `warsaw-pact:viewpoint-2` | No 1955 Western statement saying the pact formalised existing control. FRUS records the US view that it was "an interim arrangement of tactical significance". |
| `ussr-dissolved:headline` | The State Department gives 25 Dec 1991. Source 26 Dec (Council of Republics) or use 25 Dec. |
| `madrid-1997:viewpoint-2` | The NSA shows Primakov (1997) on the threat to Russian security. "New dividing lines" is not sourced to a Russian official. |
| `w2004:viewpoint-1` | Russian statements on the Baltic accession were found only in news reports. Needs a Kremlin or MFA record from 2004. |
| `w2004:viewpoint-2` | Lithuania's application (4 Jan 1994) is confirmed by its MFA. Estonia, Latvia and Baltic governments' statements are unsourced. |
| `crimea-2014:summary` | "Fighting began in eastern Ukraine that April": NATO says only 2014. Cite OHCHR or say "later in 2014". |
| `crimea-2014:viewpoint-3` | No peer-reviewed source on the 2014-crisis debate (Mearsheimer and McFaul wrote in Foreign Affairs, which is not peer-reviewed). |
| `w2023:summary` | That Turkey made the last ratification was found only in news reports. |
| `w2024:summary` | That Hungary made the last ratification (Feb 2024) was found only in news reports. |
| `seek-ukr:summary` | "The only one of the three to have submitted a formal application": not shown. NATO calls September 2022 a reiterated "request". |
| `seek-ukr:viewpoint-3`, `seek-geo:viewpoint-3` | No scholarly sources retrieved for either side. |
| `seek-ukr:date-2`, `-3`, `-4` | NATO gives only the years (2010, 2014, 2019). The months need the Verkhovna Rada laws. |
| `country-pol:bloc`, `country-csk:bloc`, `country-alb:bloc` | See "The writer's flagged items" above. |
| `country-kos:note` | NATO members' non-recognition (Spain, Greece, Romania, Slovakia) was found only in news reports and Wikipedia. Cite their foreign ministries. |
| `country-cyp:note`, `country-n-cyprus:note` | UNSC 541 confirms the 1983 declaration is "legally invalid". "Only Turkey recognises" is unsourced. |
| `country-south-ossetia:note` | "Outside Georgian government control since the early 1990s" is too strong: Georgia held parts until 2008. Consider "largely outside Georgian control since 1992". |
| `overlay-donetsk`, `overlay-luhansk`, `overlay-abkhazia` | See "The writer's flagged items" above. |
| `map-post2019` | A claim that nothing changed cannot be confirmed from a single source. Russia's 2022 annexations are unrecognised (NATO; UNGA ES-11/4). Treat it as a statement of method, or cite ES-11/4. |
| `site-start-line` | "12 to 32" is confirmed. "Why each step was contested" is editorial; several rounds have no contested viewpoints. Consider "many steps". |

### Disputed causes stated as fact

None found: every "Why it was contested" viewpoint is attributed. Editorial points are in the notes of
`w2004:summary` and `summary:summary` (calling the Baltic states "former Soviet republics"; the US
and most Allies never recognised the annexation) and `site-start-line` ("each step was contested").

### Caveats on evidence

- About 20 evidence entries were read only through search-engine excerpts, because the page blocked
  the checker or was a PDF that would have downloaded. Their `locator` says "read via search index".
  Examples: the CIA 1970 Warsaw Pact paper, UN S/26551, the NATO Greece and Türkiye history pages,
  the Finnish and Swedish 2022 statements, the WEU Protocol III, the Federal Government's Basic Law
  page and the UK National Archives Iron Curtain page. These are allowed sources, but a final reread
  of the full pages is advisable.
- One attempted fetch (CIA reading room `docs/1955-05-15.pdf`) triggered a file download in the
  browser pane. Nothing from it was used.
- Map rendering was not inspected. Notes such as "Alaska is coloured…" were checked against the
  treaty and `scripts/map-config.json` only.

## New sources (not yet in `src/data/sources.json`)

The `TODO:` placeholders map to the sources below. Accessed 28–29 November 2026 unless stated.

### NATO

- **north-atlantic-treaty**: NATO. *The North Atlantic Treaty*, Washington D.C., 4 April 1949 (with footnotes on Art. 6 and Algeria). https://www.nato.int/en/about-us/official-texts-and-resources/official-texts/1949/04/04/the-north-atlantic-treaty
- NATO. *Collective defence and Article 5* (topic page). https://www.nato.int/en/what-we-do/introduction-to-nato/collective-defence-and-article-5
- NATO. *NATO member countries* (topic page, updated 11 March 2024). https://www.nato.int/en/about-us/organization/nato-member-countries
- **madrid-declaration-1997**: NATO. *Madrid Declaration on Euro-Atlantic Security and Cooperation*, 8 July 1997. https://www.nato.int/en/about-us/official-texts-and-resources/official-texts/1997/07/08/madrid-declaration
- **founding-act**: NATO. *Founding Act on Mutual Relations, Cooperation and Security between NATO and the Russian Federation*, Paris, 27 May 1997. https://www.nato.int/en/about-us/official-texts-and-resources/official-texts/1997/05/27/founding-act
- **pfp**: NATO. *Declaration of the Heads of State and Government ("The Brussels Summit Declaration")*, 11 January 1994. https://www.nato.int/en/about-us/official-texts-and-resources/official-texts/1994/01/11/declaration-of-the-heads-of-state-and-government ; and NATO, *Partnership for Peace programme* (topic page, updated 28 June 2024). https://www.nato.int/en/what-we-do/partnerships-and-cooperation/partnership-for-peace-programme
- **prague-declaration**: NATO. *Prague Summit Declaration*, 21 November 2002. https://www.nato.int/en/about-us/official-texts-and-resources/official-texts/2002/11/21/prague-summit-declaration
- **bucharest-declaration**: NATO. *Bucharest Summit Declaration*, 3 April 2008. https://www.nato.int/en/about-us/official-texts-and-resources/official-texts/2008/04/03/bucharest-summit-declaration
- **brussels-declaration-2018**: NATO. *Brussels Summit Declaration*, 11 July 2018. https://www.nato.int/en/about-us/official-texts-and-resources/official-texts/2018/07/11/brussels-summit-declaration
- **madrid-declaration-2022**: NATO. *Madrid Summit Declaration*, 29 June 2022. https://www.nato.int/en/about-us/official-texts-and-resources/official-texts/2022/06/29/madrid-summit-declaration ; and NATO News, *Türkiye, Finland and Sweden sign agreement paving the way for Finnish and Swedish NATO membership*, 28 June 2022. https://www.nato.int/en/news-and-events/articles/news/2022/06/28/turkiye-finland-and-sweden-sign-agreement-paving-the-way-for-finnish-and-swedish-nato-membership
- NATO. *Vilnius Summit Communiqué*, 11 July 2023. https://www.nato.int/en/about-us/official-texts-and-resources/official-texts/2023/07/11/vilnius-summit-communique
- NATO. *Washington Summit Declaration*, 10 July 2024. https://www.nato.int/en/about-us/official-texts-and-resources/official-texts/2024/07/10/washington-summit-declaration
- **nac**: NATO. *North Atlantic Council (NAC)* (topic page, updated 21 October 2024). https://www.nato.int/en/about-us/organization/nato-structure/north-atlantic-council-nac
- **nato-sg**: NATO. *Mark Rutte* (biography, "Oct 2024 – Present"). https://www.nato.int/en/about-us/organization/who-we-are/nato-secretaries-general/mark-rutte
- **france-1966** (part): SHAPE. *SHAPE in France*. https://shape.nato.int/about-us/what-is-shape/shape-in-france.aspx
- NATO. *Greece and NATO* and *Türkiye and NATO* (NATO history pages; read via search index). https://www.nato.int/en/about-us/nato-history/history-by-theme/my-country-and-nato/greece-and-nato ; https://www.nato.int/en/about-us/nato-history/history-by-theme/my-country-and-nato/tuerkiye-and-nato

### Government records and transcripts

- **ww2-end**: U.S. Department of State, Office of the Historian. *Milestones: The Potsdam Conference, 1945*. https://history.state.gov/milestones/1937-1945/potsdam-conf ; U.S. National Archives, *Japanese Instrument of Surrender* (read via search index). https://www.archives.gov/college-park/highlights/japanese-surrender
- **allied-belligerents-1945**: United Nations. *Preparatory Years: UN Charter History* (lists the 26 signatories and 21 adherents of the Declaration by United Nations). https://www.un.org/en/about-us/history-of-the-un/preparatory-years
- **berlin-blockade**: Office of the Historian. *Milestones: The Berlin Airlift, 1948–1949*. https://history.state.gov/milestones/1945-1952/berlin-airlift
- **brussels-treaty**: Office of the Historian. *Milestones: North Atlantic Treaty Organization (NATO), 1949*. https://history.state.gov/milestones/1945-1952/nato ; *Foreign Relations of the United States (FRUS), 1948, vol. III*, doc. 150 (Washington Exploratory Conversations on Security, 9 Sept 1948). https://history.state.gov/historicaldocuments/frus1948v03/d150
- **iron-curtain-speech-1946**: The National Archives (UK). *Cold War on File: 'Iron curtain' speech* (FO 371/51624; read via search index). https://www.nationalarchives.gov.uk/education/resources/cold-war-on-file/iron-curtain-speech/
- **tito-stalin-split**: FRUS 1948, vol. IV, doc. 697 (Editorial Note on the Cominform resolution of 28 June 1948). https://history.state.gov/historicaldocuments/frus1948v04/d697
- **paris-agreements-1954**: FRUS 1952–54, vol. VII pt 1, doc. 252 (Editorial Note on the EDC vote and the London/Paris agreements). https://history.state.gov/historicaldocuments/frus1952-54v07p1/d252 ; Federal Government of Germany, *Basic Law for the Federal Republic of Germany* (read via search index). https://www.bundesregierung.de/breg-en/federal-government/basic-law-for-the-federal-republic-of-germany-482266
- **warsaw-treaty**: Office of the Historian. *Milestones: The Warsaw Treaty Organization, 1955*. https://history.state.gov/milestones/1953-1960/warsaw-treaty ; *Milestones: Soviet Invasion of Czechoslovakia, 1968*. https://history.state.gov/milestones/1961-1968/soviet-invasion-czechoslavkia ; FRUS 1955–57, vol. XXV, doc. 196 (NSC report on Hungary). https://history.state.gov/historicaldocuments/frus1955-57v25/d196
- **western-statement-1955** (not found; nearest): FRUS 1955–57, vol. XXV, doc. 14 (Editorial Note; read via search index). https://history.state.gov/historicaldocuments/frus1955-57v25/d14
- CIA. *Central Intelligence Bulletin*, 13 September 1968, CIA-RDP79T00975A012100040001-2 (Albania item, p. 11). https://www.cia.gov/readingroom/print/74277
- CIA. Reading-room document of 1 December 1970 on the Warsaw Pact command (read via search index only). https://cia.gov/readingroom/docs/1970-12-01.pdf
- **france-1966**: FRUS 1964–68, vol. XIII, doc. 154 (US aide-mémoire to France, 12 April 1966). https://history.state.gov/historicaldocuments/frus1964-68v13/d154
- **greece-1974**: FRUS 1969–76, vol. XXX, doc. 25 (USNATO telegram, 16 Sept 1974). https://history.state.gov/historicaldocuments/frus1969-76v30/d25
- **greece-1980**: FRUS 1977–80, vol. XXI, doc. 209 and Preface. https://history.state.gov/historicaldocuments/frus1977-80v21/d209 ; https://history.state.gov/historicaldocuments/frus1977-80v21/preface
- FRUS 1944, vol. III, doc. 560 (Harriman telegram on the Finnish armistice, 19 Sept 1944; read via search index). https://history.state.gov/historicaldocuments/frus1944v03/d560
- **prague-protocol**: Ministry of Foreign Affairs of the Czech Republic. *Minister Lipavský Received the Seal and Stamp of the Protocol on the Dissolution of the Warsaw Pact*. https://mzv.gov.cz/jnp/en/issues_and_press/press_releases/minister_lipavsky_received_the_seal_and.html
- **ussr-dissolution**: Office of the Historian. *Milestones: The Collapse of the Soviet Union*. https://history.state.gov/milestones/1989-1992/collapse-soviet-union ; United Nations. *Member States: Russian Federation*. https://www.un.org/en/about-us/member-states/russian-federation
- **france-2009**: Présidence de la République. *Déclaration de M. Nicolas Sarkozy … sur le retour de la France dans le commandement intégré de l'OTAN et la Défense européenne*, Paris, 11 March 2009. https://www.elysee.fr/nicolas-sarkozy/2009/03/11/declaration-de-m-nicolas-sarkozy-president-de-la-republique-sur-le-retour-de-la-france-dans-le-commandement-integre-de-lotan-et-la-defense-europeenne-a-paris-le-11-mars-2009
- **russian-statement-2008**: President of Russia. *Press Statement and Answers to Journalists' Questions Following a Meeting of the Russia-NATO Council*, Bucharest, 4 April 2008. http://en.kremlin.ru/events/president/transcripts/24903
- **georgia-2008**: President of Russia. *Meeting with Defence Minister Anatoly Serdyukov and chief of Armed Forces General Staff Nikolai Makarov*, 12 August 2008. http://en.kremlin.ru/events/president/transcripts/1069 ; *Statement by President of Russia Dmitry Medvedev*, 26 August 2008. http://en.kremlin.ru/events/president/transcripts/1222
- **kremlin-address-2014-03-18**: President of Russia. *Address by President of the Russian Federation*, 18 March 2014. http://en.kremlin.ru/events/president/news/20603
- **kremlin-address-2022-02-24**: President of Russia. *Address by the President of the Russian Federation*, 24 February 2022. http://en.kremlin.ru/events/president/news/67843
- **russian-statement-2022-05**: President of Russia. *CSTO summit*, 16 May 2022 (Putin's remarks). http://en.kremlin.ru/events/president/news/68418
- **fin-swe-applications**: Finnish Government. *Joint statement by the President of the Republic and Prime Minister of Finland on Finland's NATO membership*, 12 May 2022 (read via search index). https://valtioneuvosto.fi/en/-/10616/joint-statement-by-the-president-of-the-republic-and-prime-minister-of-finland-on-finland-s-nato-membership ; Government of Sweden (via Embassy of Sweden). *The Government has decided that Sweden will apply for NATO membership*, 16 May 2022 (read via search index). https://www.swedenabroad.se/en/embassies/japan-tokyo/current/news/the-government-has-decided-that-sweden-will-apply-for-nato-membership/
- President of Ukraine. *We are taking our decisive step by signing Ukraine's application for accelerated accession to NATO*, 30 September 2022. https://www.president.gov.ua/en/news/mi-robimo-svij-viznachalnij-krok-pidpisuyuchi-zayavku-ukrayi-78173
- **baltic-applications** (Lithuania only): Ministry of Foreign Affairs of Lithuania. *Lithuania–NATO chronology of events* (read via search index). https://nato.mfa.lt/en/lithuania-nato/chronology-of-events/55
- **unga-68-262**: United Nations General Assembly. *Territorial integrity of Ukraine*, A/RES/68/262, 27 March 2014. https://digitallibrary.un.org/record/767883
- **northern-cyprus-recognition** (part): UN Security Council. Resolution 541 (1983), 18 Nov 1983 (via UNHCR Refworld). https://www.refworld.org/legal/resolution/unsc/1983/en/8954 ; UNFICYP. *Mandate*. https://unficyp.unmissions.org/mandate
- **abkhazia**: UN Peacekeeping. *UNOMIG Background* (read via search index). https://peacekeeping.un.org/mission/past/unomig/background.html ; UN Secretary-General, report S/26551 (1993; read via search index). https://digitallibrary.un.org/record/174757/files/S_26551-EN.pdf
- **transnistria** (part): OSCE Mission to Moldova (read via search index). https://osce.org/mission-to-moldova/105897

### Declassified collections and archives

- **two-plus-four**: German Historical Institute Washington, *German History in Documents and Images*. *Two-Plus-Four Treaty on Germany (September 12, 1990)*. https://germanhistorydocs.org/en/a-new-germany-1990-2023/ghdi:document-176
- **warsaw-treaty** / **soviet-statement-1955**: Yale Law School, Avalon Project. *The Warsaw Security Pact: May 14, 1955*. https://avalon.law.yale.edu/20th_century/warsaw.asp
- **soviet-bloc-membership** (part): Avalon Project. *Armistice Agreement with Hungary; January 20, 1945*. https://avalon.law.yale.edu/wwii/hungary.asp ; *…with Bulgaria; October 28, 1944*. https://avalon.law.yale.edu/wwii/bulgaria.asp ; *…with Rumania; September 12, 1944*. https://avalon.law.yale.edu/wwii/rumania.asp ; WWII documents index. https://avalon.law.yale.edu/subject_menus/wwii.asp
- Avalon Project. *Protocol No. III on the Control of Armaments* (WEU, Paris, 23 Oct 1954; read via search index). https://avalon.law.yale.edu/20th_century/we005.asp
- **russian-statement-1997** (partial): National Security Archive. *NATO Expansion: What Yeltsin Heard*, Briefing Book, 16 March 2018. https://nsarchive.gwu.edu/briefing-book/russia-programs/2018-03-16/nato-expansion-what-yeltsin-heard

### Peer-reviewed research and datasets

- **south-ossetia**: University of Edinburgh, PA-X Peace Agreements Database. *Agreement on Principles of Settlement of the Georgian-Ossetian Conflict (Sochi Agreement)*, 24 June 1992. https://www.peaceagreements.org/view/1699
- **transnistria**: PA-X. *Agreement on the Principles for a Peaceful Settlement of the Armed Conflict in the Dniester Region of the Republic of Moldova*, 21 July 1992 (read via search index). https://www.peaceagreements.org/agreements/1024
- **scholarship-2022**: Alex Hughes. "Plan Z: …" *Journal of Advanced Military Studies* 14(2), Fall 2023 (Marine Corps University Press). https://www.usmcu.edu/Outreach/Marine-Corps-University-Press/MCU-Journal/JAMS-vol-14-no-2/Plan-Z/
- James Goldgeier and Joshua R. Itzkowitz Shifrinson. "Evaluating NATO enlargement: scholarly debates, policy implications, and roads not taken." *International Politics* 57 (2020): 291–321 (abstract read via search index). https://doi.org/10.1057/s41311-020-00243-7
- Existing `sarotte-2019` has no URL in `sources.json`. Suggested: https://www.belfercenter.org/publication/how-enlarge-nato-debate-inside-clinton-administration-1993-95

### Placeholders with no allowed source found

`TODO:western-statement-1955`, `TODO:russian-statement-2004`, `TODO:scholarship-2014`,
`TODO:scholarship-2008`, `TODO:kosovo-recognition`, `TODO:donbas-2014` (for the April 2014 start
dates), and the "only Turkey recognises" part of `TODO:northern-cyprus-recognition`. `TODO:imc` is
covered by the NATO member-countries page and FRUS 1964–68 doc. 154.
