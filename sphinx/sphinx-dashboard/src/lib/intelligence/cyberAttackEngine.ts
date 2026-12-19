// cyberAttackEngine.ts
// SPHINX Tactical Cyber Attack Sentinel Engine
// Tracks real-time global cyber attack telemetry, generates ballistic trajectory arcs,
// aggregates sector impacts, and archives landmark historical cyber warfare dossiers.

export type CyberAttackSeverity = 'low' | 'medium' | 'high' | 'critical';

export type AttackVector = 
  | 'ddos' 
  | 'ransomware' 
  | 'scada_ot' 
  | 'zero_day' 
  | 'apt_espionage' 
  | 'satellite_jam' 
  | 'supply_chain' 
  | 'wiper' 
  | 'credential_stuffing' 
  | 'bgp_hijack';

export type TargetSector = 
  | 'energy_grid' 
  | 'water_dam' 
  | 'telecom' 
  | 'healthcare' 
  | 'defense_gov' 
  | 'finance' 
  | 'nuclear_scada' 
  | 'transportation' 
  | 'cloud_backbone';

export interface LiveCyberAttack {
  id: string;
  timestamp: string;
  originCountry: string;
  originCountryCode: string;
  originCity: string;
  originCoords: [number, number]; // [lon, lat]
  originIp: string;
  originAsn: string;
  targetCountry: string;
  targetCountryCode: string;
  targetCity: string;
  targetSector: TargetSector;
  targetCoords: [number, number]; // [lon, lat]
  targetEntity: string;
  vector: AttackVector;
  severity: CyberAttackSeverity;
  bandwidthGbps: number;
  cve?: string;
  mitreTactic: string;
  portProtocol: string;
  description: string;
}

export interface HistoricalCyberIncident {
  id: string;
  name: string;
  year: number;
  dateStr: string;
  targetSector: TargetSector;
  targetEntity: string;
  targetCoords: [number, number]; // [lon, lat]
  targetCountry: string;
  attackerGroup: string;
  attackerCountry: string;
  vector: AttackVector;
  cve?: string;
  impactSummary: string;
  technicalDetails: string;
  remediation: string;
  blastRadiusMiles: number;
  estimatedDamageUsd: string;
  mitreTactics: string[];
  severity: CyberAttackSeverity;
}

export interface ThreatActorProfile {
  id: string;
  name: string;
  originCountry: string;
  aliases: string[];
  firstObserved: number;
  primaryTargets: TargetSector[];
  signatureTactics: string[];
  activeCampaigns: string;
  threatLevel: CyberAttackSeverity;
  cveExploited: string[];
}

// 18 Landmark Historical Cyber Warfare & Critical Infrastructure Incidents
export const HISTORICAL_CYBER_INCIDENTS: HistoricalCyberIncident[] = [
  {
    id: 'hist-stuxnet-2010',
    name: 'Operation Olympic Games (Stuxnet)',
    year: 2010,
    dateStr: 'June 2010',
    targetSector: 'nuclear_scada',
    targetEntity: 'Natanz Uranium Enrichment Facility',
    targetCoords: [51.7247, 33.7226], // Natanz, Iran
    targetCountry: 'Iran',
    attackerGroup: 'Equation Group (US / Israel Alleged)',
    attackerCountry: 'United States / Israel',
    vector: 'scada_ot',
    cve: 'CVE-2010-2568, CVE-2010-2729',
    impactSummary: 'Physical destruction of ~1,000 IR-1 centrifuges through rogue frequency converter drive manipulation.',
    technicalDetails: 'First cyber weapon to inflict physical kinetic damage. Exploited 4 zero-days, infected Siemens Step7 PLCs controlling variable-frequency drives, and spoofed diagnostic feedback loops to human operators.',
    remediation: 'Air-gapped firmware signature verification, Siemens S7 PLC code integrity locks, strictly segregated ICS engineering workstations.',
    blastRadiusMiles: 15,
    estimatedDamageUsd: '$1.2 Billion',
    mitreTactics: ['T0831 (Manipulation of Control)', 'T0855 (Unauthorized Command Message)', 'T0886 (Remote System Discovery)'],
    severity: 'critical'
  },
  {
    id: 'hist-shamoon-2012',
    name: 'Shamoon / Disttrack Wiper',
    year: 2012,
    dateStr: 'August 2012',
    targetSector: 'energy_grid',
    targetEntity: 'Saudi Aramco Oil Infrastructure',
    targetCoords: [50.1340, 26.3050], // Dhahran, Saudi Arabia
    targetCountry: 'Saudi Arabia',
    attackerGroup: 'Cutting Sword of Justice (Iran Alleged)',
    attackerCountry: 'Iran',
    vector: 'wiper',
    cve: 'N/A (Raw Disk Wiper)',
    impactSummary: '35,000 corporate workstations destroyed; hard drives overwritten with burning US flag images, forcing global oil trading onto paper/typewriters.',
    technicalDetails: 'Propagated across corporate LAN via domain admin credentials; installed unsigned RawDisk kernel driver to systematically wipe Master Boot Record (MBR) and partition tables.',
    remediation: 'Zero-trust enterprise segmentation between IT and OT; kernel driver signing validation; offline backup validation.',
    blastRadiusMiles: 120,
    estimatedDamageUsd: '$850 Million',
    mitreTactics: ['T1561 (Disk Wipe)', 'T1078 (Valid Accounts)', 'T1021 (Remote Services)'],
    severity: 'critical'
  },
  {
    id: 'hist-target-2013',
    name: 'Target Corporation HVAC Infiltration',
    year: 2013,
    dateStr: 'November 2013',
    targetSector: 'finance',
    targetEntity: 'Target Corp Retail POS System',
    targetCoords: [-93.2650, 44.9778], // Minneapolis, MN
    targetCountry: 'United States',
    attackerGroup: 'FIN6 / BlackPOS Syndicate',
    attackerCountry: 'Eastern Europe / Russia',
    vector: 'supply_chain',
    cve: 'CVE-2013-3906',
    impactSummary: 'Exfiltration of 40 million credit/debit card numbers and 70 million customer PII records.',
    technicalDetails: 'Stole portal credentials from third-party refrigeration vendor (Fazio Mechanical); traversed internal IT network to Point of Sale registers and deployed Kaptoxa RAM scraper.',
    remediation: 'Vendor portal multi-factor authentication (MFA); micro-segmentation of payment card environments (PCI-DSS Scoping); TLS memory encryption.',
    blastRadiusMiles: 2500,
    estimatedDamageUsd: '$292 Million',
    mitreTactics: ['T1195 (Supply Chain Compromise)', 'T1005 (Data from Local System)', 'T1048 (Exfiltration Over Alternative Protocol)'],
    severity: 'high'
  },
  {
    id: 'hist-sony-2014',
    name: 'Sony Pictures Cyber Destruction',
    year: 2014,
    dateStr: 'November 2014',
    targetSector: 'telecom',
    targetEntity: 'Sony Pictures Entertainment',
    targetCoords: [-118.4004, 34.0205], // Culver City, CA
    targetCountry: 'United States',
    attackerGroup: 'Lazarus Group (Guardians of Peace / DPRK)',
    attackerCountry: 'North Korea',
    vector: 'wiper',
    cve: 'CVE-2014-4114',
    impactSummary: 'Complete operational shutdown of studio; unreleased films, executive emails, and SSNs leaked; thousands of servers wiped with Destover malware.',
    technicalDetails: 'Spear-phishing emails targeting sysadmins; lateral SMB spread using Mimikatz-harvested hashes; deployed Destover wiper with EldoS RawDisk driver to destroy partition tables.',
    remediation: 'Mandatory FIDO2 security keys for administrative tiers; continuous memory scraping surveillance; compartmentalized SAN storage.',
    blastRadiusMiles: 45,
    estimatedDamageUsd: '$171 Million',
    mitreTactics: ['T1566 (Phishing)', 'T1003 (OS Credential Dumping)', 'T1561.002 (Disk Structure Wipe)'],
    severity: 'high'
  },
  {
    id: 'hist-ukraine-grid-2015',
    name: 'Ukraine Power Grid Blackout (BlackEnergy 3)',
    year: 2015,
    dateStr: 'December 23, 2015',
    targetSector: 'energy_grid',
    targetEntity: 'Prykarpattyaoblenergo Regional Grid',
    targetCoords: [24.7111, 48.9226], // Ivano-Frankivsk, Ukraine
    targetCountry: 'Ukraine',
    attackerGroup: 'Sandworm (Russian GRU Unit 74455)',
    attackerCountry: 'Russia',
    vector: 'scada_ot',
    cve: 'CVE-2014-4114',
    impactSummary: '230,000 citizens plunged into freezing darkness for up to 6 hours; 30 regional substations disconnected.',
    technicalDetails: 'Compromised VPN credentials without MFA; took over SCADA HMI consoles via Remote Desktop; systematically opened circuit breakers; flashed serial-to-Ethernet converters with rogue firmware; launched TDoS attack on call center to blind dispatchers.',
    remediation: 'Fallback manual mechanical switching drills; air-gapped substation SCADA links; serial bridge firmware signing.',
    blastRadiusMiles: 120,
    estimatedDamageUsd: '$65 Million',
    mitreTactics: ['T0813 (Denial of Control)', 'T0836 (Modify Parameter)', 'T0806 (Brute Force I/O)'],
    severity: 'critical'
  },
  {
    id: 'hist-dyn-mirai-2016',
    name: 'Dyn DNS Mirai Botnet Tsunami',
    year: 2016,
    dateStr: 'October 21, 2016',
    targetSector: 'telecom',
    targetEntity: 'Dyn Managed DNS Backbone',
    targetCoords: [-71.4647, 42.9956], // Manchester, NH
    targetCountry: 'United States',
    attackerGroup: 'Mirai Operators (Paras Jha et al.)',
    attackerCountry: 'United States / Global',
    vector: 'ddos',
    cve: 'N/A (Telnet Default Credentials)',
    impactSummary: '1.2 Tbps DDoS assault took down Twitter, Netflix, GitHub, PayPal, and Reddit across the US East Coast and Western Europe.',
    technicalDetails: 'Automated Telnet scanning with 62 hardcoded factory default password pairs (admin:admin, root:vizxv); weaponized 100,000+ IP cameras and DVRs to flood Dyn Anycast DNS with TCP SYN, ACK, and DNS water torture requests.',
    remediation: 'Banning default telnet credentials in consumer IoT; automated BGP Flowspec route cleansing; distributed multi-provider DNS anycast topologies.',
    blastRadiusMiles: 3000,
    estimatedDamageUsd: '$110 Million',
    mitreTactics: ['T1498 (Network Denial of Service)', 'T1499 (Endpoint DoS)', 'T1078 (Valid Accounts)'],
    severity: 'high'
  },
  {
    id: 'hist-industroyer-2016',
    name: 'Industroyer / CrashOverride Kiev Substation',
    year: 2016,
    dateStr: 'December 17, 2016',
    targetSector: 'energy_grid',
    targetEntity: 'Ukrenergo Pivnichna 330kV Substation',
    targetCoords: [30.5234, 50.4501], // Kyiv, Ukraine
    targetCountry: 'Ukraine',
    attackerGroup: 'Sandworm (Russian GRU Unit 74455)',
    attackerCountry: 'Russia',
    vector: 'scada_ot',
    cve: 'CVE-2015-5374',
    impactSummary: 'Direct automated protocol de-energization of Kyiv transmission grid, causing total blackout of northern capital district.',
    technicalDetails: 'First modular malware speaking native industrial power protocols directly (IEC 60870-5-104, IEC 60870-5-101, IEC 61850, OPC DA). Executed automated sequence to open breakers and terminate protective relays.',
    remediation: 'Deep Packet Inspection (DPI) firewalls with IEC 60870 protocol syntax validation; out-of-band trip-coil trip verification.',
    blastRadiusMiles: 60,
    estimatedDamageUsd: '$80 Million',
    mitreTactics: ['T0855 (Unauthorized Command Message)', 'T0831 (Manipulation of Control)', 'T0838 (Inhibit Response Function)'],
    severity: 'critical'
  },
  {
    id: 'hist-wannacry-2017',
    name: 'WannaCry Global Ransomware Pandemic',
    year: 2017,
    dateStr: 'May 12, 2017',
    targetSector: 'healthcare',
    targetEntity: 'UK National Health Service (NHS) & Global',
    targetCoords: [-0.1278, 51.5074], // London, UK
    targetCountry: 'United Kingdom',
    attackerGroup: 'Lazarus Group (DPRK)',
    attackerCountry: 'North Korea',
    vector: 'ransomware',
    cve: 'CVE-2017-0144 (EternalBlue SMBv1)',
    impactSummary: 'Paralyzed 80 NHS trusts; diverted 19,000 emergency medical appointments; infected 300,000+ computers in 150 nations in 24 hours.',
    technicalDetails: 'Combined leaked NSA EternalBlue exploit with DoublePulsar backdoor to achieve self-propagating worm capabilities over port 445; stopped only when Marcus Hutchins registered the killswitch domain.',
    remediation: 'Disabling legacy SMBv1 protocol globally; rapid deployment of MS17-010 security bulletin; edge port 445 perimeter drops.',
    blastRadiusMiles: 4000,
    estimatedDamageUsd: '$4.0 Billion',
    mitreTactics: ['T1210 (Exploitation of Remote Services)', 'T1486 (Data Encrypted for Impact)', 'T1083 (File Discovery)'],
    severity: 'critical'
  },
  {
    id: 'hist-notpetya-2017',
    name: 'NotPetya Destructive Supply Chain Wiper',
    year: 2017,
    dateStr: 'June 27, 2017',
    targetSector: 'transportation',
    targetEntity: 'A.P. Møller-Maersk & Global Logistics',
    targetCoords: [12.5683, 55.6761], // Copenhagen, Denmark
    targetCountry: 'Denmark / Ukraine / Global',
    attackerGroup: 'Sandworm (Russian GRU Unit 74455)',
    attackerCountry: 'Russia',
    vector: 'wiper',
    cve: 'CVE-2017-0144, CVE-2017-0145',
    impactSummary: 'Most economically devastating cyber attack in history; shut down 76 shipping terminals globally; Maersk rebuilt entire active directory from single offline domain controller in Ghana.',
    technicalDetails: 'Backdoored M.E.Doc Ukrainian accounting software update server; automated worm combining EternalBlue with Mimikatz and PsExec to silently wipe MBR and $MFT on all reachable endpoints.',
    remediation: 'Cryptographic software supply chain signing validation; network micro-segmentation; air-gapped immutable domain controller backups.',
    blastRadiusMiles: 6000,
    estimatedDamageUsd: '$10.0 Billion',
    mitreTactics: ['T1195.002 (Compromise Software Supply Chain)', 'T1561.002 (Disk Structure Wipe)', 'T1021.002 (SMB/Windows Admin Shares)'],
    severity: 'critical'
  },
  {
    id: 'hist-triton-2017',
    name: 'Triton / Trisis Petrochemical Safety Override',
    year: 2017,
    dateStr: 'December 2017',
    targetSector: 'nuclear_scada',
    targetEntity: 'Petrochemical Facility Safety Instrumented Systems',
    targetCoords: [50.0500, 26.3500], // Eastern Province, Saudi Arabia
    targetCountry: 'Saudi Arabia',
    attackerGroup: 'Central Scientific Research Institute of Chemistry and Mechanics (CNIIHM / Russia)',
    attackerCountry: 'Russia',
    vector: 'scada_ot',
    cve: 'Zero-day Schneider Electric Triconex',
    impactSummary: 'Infiltrated physical Safety Instrumented Systems (SIS) controllers designed to prevent catastrophic toxic gas leaks and explosions.',
    technicalDetails: 'Targeted Schneider Electric Triconex safety PLCs using proprietary TriStation protocol; injected memory payload attempting to suppress emergency shutdown routines while operators were unaware.',
    remediation: 'Physical key-switch position enforcement on SIS controllers; independent hardware-level interlocks that cannot be overridden by software.',
    blastRadiusMiles: 30,
    estimatedDamageUsd: '$150 Million',
    mitreTactics: ['T0857 (System Firmware Compromise)', 'T0838 (Inhibit Response Function)', 'T0858 (Change Operating Mode)'],
    severity: 'critical'
  },
  {
    id: 'hist-solarwinds-2020',
    name: 'SolarWinds Orion SUNBURST Supply Chain Intrusion',
    year: 2020,
    dateStr: 'December 2020',
    targetSector: 'defense_gov',
    targetEntity: 'US Federal Government & 18,000 Enterprises',
    targetCoords: [-97.7431, 30.2672], // Austin, TX / Washington, DC
    targetCountry: 'United States',
    attackerGroup: 'Cozy Bear (APT29 / Russian SVR)',
    attackerCountry: 'Russia',
    vector: 'supply_chain',
    cve: 'CVE-2020-10148',
    impactSummary: 'Trojanized IT management software granted deep espionage backdoors into DHS, Treasury, State Department, Pentagon, and Fortune 500 networks.',
    technicalDetails: 'Inserted SUNBURST backdoor into `SolarWinds.Orion.Core.BusinessLayer.dll` inside the vendor build pipeline; utilized sophisticated domain name DGA and sleep periods to evade endpoint detection.',
    remediation: 'Reproducible builds and software bill of materials (SBOM) auditing; automated canary build environment isolation.',
    blastRadiusMiles: 3000,
    estimatedDamageUsd: '$2.5 Billion',
    mitreTactics: ['T1195.002 (Software Supply Chain)', 'T1071.001 (Web Protocols C2)', 'T1055 (Process Injection)'],
    severity: 'critical'
  },
  {
    id: 'hist-oldsmar-water-2021',
    name: 'Oldsmar Water Treatment Lye Tampering',
    year: 2021,
    dateStr: 'February 5, 2021',
    targetSector: 'water_dam',
    targetEntity: 'Oldsmar Municipal Water Treatment Plant',
    targetCoords: [-82.6835, 28.0342], // Oldsmar, FL
    targetCountry: 'United States',
    attackerGroup: 'Unidentified Threat Actor',
    attackerCountry: 'Unknown',
    vector: 'scada_ot',
    cve: 'N/A (Exposed TeamViewer & Shared Passwords)',
    impactSummary: 'Intruder seized control of plant HMI and increased sodium hydroxide (lye) concentration from 100 ppm to a lethal 11,100 ppm.',
    technicalDetails: 'Exploited dormant TeamViewer software installed on an operator PC running deprecated Windows 7 without firewall filtering; alert operator noticed mouse moving autonomously and reversed setpoint immediately.',
    remediation: 'Elimination of consumer remote access tools on ICS networks; hardware pH boundary sensors with non-digital shutdown cutoffs.',
    blastRadiusMiles: 15,
    estimatedDamageUsd: '$2.5 Million',
    mitreTactics: ['T0855 (Unauthorized Command Message)', 'T0836 (Modify Parameter)', 'T1078 (Valid Accounts)'],
    severity: 'critical'
  },
  {
    id: 'hist-colonial-pipeline-2021',
    name: 'Colonial Pipeline Critical Fuel Extortion',
    year: 2021,
    dateStr: 'May 7, 2021',
    targetSector: 'energy_grid',
    targetEntity: 'Colonial Pipeline Company',
    targetCoords: [-84.3880, 33.7490], // Alpharetta / Atlanta, GA
    targetCountry: 'United States',
    attackerGroup: 'DarkSide Ransomware Cartel',
    attackerCountry: 'Russia',
    vector: 'ransomware',
    cve: 'N/A (Compromised Legacy VPN Password)',
    impactSummary: 'Halted 5,500 miles of pipeline carrying 45% of East Coast gasoline, diesel, and jet fuel; panic buying caused widespread filling station dryouts.',
    technicalDetails: 'Breached via single compromised password found on dark web for an inactive legacy VPN account without MFA; company proactively shut down OT pipeline transmission to prevent ransomware from crossing IT/OT bridge.',
    remediation: 'TSA Security Directives mandating OT/IT isolation, mandatory multi-factor authentication, and continuous architecture reviews.',
    blastRadiusMiles: 1500,
    estimatedDamageUsd: '$4.4 Million (Ransom) + $48 Million (Direct)',
    mitreTactics: ['T1078.002 (Domain Accounts)', 'T1486 (Data Encrypted for Impact)', 'T1133 (External Remote Services)'],
    severity: 'critical'
  },
  {
    id: 'hist-jbs-meat-2021',
    name: 'JBS Foods Meat Supply Cyber Interruption',
    year: 2021,
    dateStr: 'May 30, 2021',
    targetSector: 'transportation',
    targetEntity: 'JBS USA Food Processing Facilities',
    targetCoords: [-104.9903, 39.7392], // Greeley / Denver, CO
    targetCountry: 'United States / Australia',
    attackerGroup: 'REvil / Sodinokibi',
    attackerCountry: 'Russia',
    vector: 'ransomware',
    cve: 'CVE-2021-30116 (Kaseya Zero-day link)',
    impactSummary: 'Halted slaughter operations across 9 US beef plants representing 20% of the entire United States meat processing capacity.',
    technicalDetails: 'Network penetration through remote management gateway; deployed double-extortion ransomware with AES/Salsa20 encryption; paid $11M in Bitcoin to decrypt operational servers.',
    remediation: 'Air-gapped factory processing floor telemetry; redundant hot-site infrastructure for critical livestock processing automation.',
    blastRadiusMiles: 1800,
    estimatedDamageUsd: '$11.0 Million (Ransom) + $100 Million (Losses)',
    mitreTactics: ['T1486 (Data Encrypted for Impact)', 'T1489 (Service Stop)', 'T1490 (Inhibit System Recovery)'],
    severity: 'high'
  },
  {
    id: 'hist-viasat-acidrain-2022',
    name: 'Viasat KA-SAT AcidRain Satellite Sabotage',
    year: 2022,
    dateStr: 'February 24, 2022',
    targetSector: 'telecom',
    targetEntity: 'Viasat KA-SAT Satellite Terminals',
    targetCoords: [30.5234, 50.4501], // Ukraine / Europe
    targetCountry: 'Ukraine / Germany / EU',
    attackerGroup: 'Sandworm (Russian GRU Unit 74455)',
    attackerCountry: 'Russia',
    vector: 'wiper',
    cve: 'CVE-2021-44228 (Log4j used in entry)',
    impactSummary: 'Bricked tens of thousands of satellite ground modems across Ukraine at hour zero of invasion; disabled remote telemetry for 5,800 German Enercon wind turbines.',
    technicalDetails: 'Exploited misconfigured VPN to gain management access to Skylogic satellite ground segment; broadcast AcidRain ELF wiper directly to SurfBeam consumer terminals, overwriting flash memory and U-Boot bootloader.',
    remediation: 'Cryptographic hardware attestation on satellite terminals; terminal management network segmentation; factory physical re-flash procedures.',
    blastRadiusMiles: 2000,
    estimatedDamageUsd: '$350 Million',
    mitreTactics: ['T1495 (Firmware Corruption)', 'T1561.001 (Disk Content Wipe)', 'T0857 (System Firmware Compromise)'],
    severity: 'critical'
  },
  {
    id: 'hist-costa-rica-2022',
    name: 'Costa Rica State of Emergency Cyber Blackout',
    year: 2022,
    dateStr: 'April 2022',
    targetSector: 'defense_gov',
    targetEntity: 'Ministry of Finance & Social Security (CCSS)',
    targetCoords: [-84.0907, 9.9281], // San José, Costa Rica
    targetCountry: 'Costa Rica',
    attackerGroup: 'Conti Ransomware Syndicate',
    attackerCountry: 'Russia',
    vector: 'ransomware',
    cve: 'CVE-2021-44228, CVE-2020-1472',
    impactSummary: 'First time in history a nation declared a national state of emergency due to a cyber attack; collapsed customs, tax collection, and public hospital systems.',
    technicalDetails: 'Spear-phishing delivering Cobalt Strike; utilized Zerologon to compromise active directory; exfiltrated terabytes of state tax data; threatened complete overthrow of governmental digital infrastructure.',
    remediation: 'National Cybersecurity Operations Center creation; international cyber coalition emergency response deployment; zero-trust MFA rollout.',
    blastRadiusMiles: 150,
    estimatedDamageUsd: '$125 Million',
    mitreTactics: ['T1486 (Data Encrypted for Impact)', 'T1068 (Exploitation for Privilege Escalation)', 'T1567 (Exfiltration Over Web Service)'],
    severity: 'high'
  },
  {
    id: 'hist-volt-typhoon-2024',
    name: 'Volt Typhoon Critical Infrastructure Pre-Positioning',
    year: 2024,
    dateStr: 'February 2024 (CISA Advisory)',
    targetSector: 'energy_grid',
    targetEntity: 'US Maritime Ports, Water Utilities & Power Grids',
    targetCoords: [144.7937, 13.4443], // Guam & US West Coast
    targetCountry: 'United States',
    attackerGroup: 'Volt Typhoon (Vanguard Panda / PRC State-Sponsored)',
    attackerCountry: 'China',
    vector: 'apt_espionage',
    cve: 'CVE-2023-4966 (Citrix Bleed), CVE-2023-2868',
    impactSummary: 'Uncovered deep strategic pre-positioning within US telecommunications, water, and power grids designed to sever US military logistics in the event of a Taiwan crisis.',
    technicalDetails: 'Living-off-the-Land (LotL) tactics exclusively; avoided malware; utilized native Windows binaries (wmic, certutil, powershell) and stolen administrator credentials; routed traffic through compromised SOHO routers (KV-botnet) to mask origins.',
    remediation: 'Aggressive hunting for LotL administrative activity; router firmware zeroization; strict behavioral anomaly detection on command line executions.',
    blastRadiusMiles: 6000,
    estimatedDamageUsd: '$500 Million (Remediation)',
    mitreTactics: ['T1059.001 (PowerShell)', 'T1047 (WMI)', 'T1078 (Valid Accounts)', 'T1572 (Protocol Tunneling)'],
    severity: 'critical'
  },
  {
    id: 'hist-change-healthcare-2024',
    name: 'Change Healthcare Prescription Settlement Paralyzation',
    year: 2024,
    dateStr: 'February 21, 2024',
    targetSector: 'healthcare',
    targetEntity: 'Change Healthcare (UnitedHealth Group)',
    targetCoords: [-86.7816, 36.1627], // Nashville, TN
    targetCountry: 'United States',
    attackerGroup: 'ALPHV / BlackCat Ransomware Cartel',
    attackerCountry: 'Russia',
    vector: 'ransomware',
    cve: 'CVE-2024-1709 (ConnectWise ScreenConnect link)',
    impactSummary: 'Crippled 50% of all US medical claims and pharmacy prescription verifications; patients unable to receive insulin and cancer therapies; doctors took out personal loans to stay open.',
    technicalDetails: 'Compromised Citrix remote portal without MFA; exfiltrated 6TB of health records; encrypted mission-critical database clusters; UnitedHealth paid a $22 million Bitcoin ransom.',
    remediation: 'Universal MFA mandate across all enterprise and vendor entry points; segregated offsite database reconciliation pipelines.',
    blastRadiusMiles: 3000,
    estimatedDamageUsd: '$2.0 Billion',
    mitreTactics: ['T1133 (External Remote Services)', 'T1486 (Data Encrypted for Impact)', 'T1567 (Exfiltration Over Web Service)'],
    severity: 'critical'
  }
];

// MITRE ATT&CK State-Sponsored Threat Actor Dossiers
export const THREAT_ACTOR_PROFILES: ThreatActorProfile[] = [
  {
    id: 'actor-volt-typhoon',
    name: 'Volt Typhoon (Vanguard Panda)',
    originCountry: 'China',
    aliases: ['BRONZE SILHOUETTE', 'Insidious Taurus', 'Dev-0391'],
    firstObserved: 2021,
    primaryTargets: ['energy_grid', 'water_dam', 'telecom', 'transportation'],
    signatureTactics: ['Living-off-the-Land (LotL)', 'SOHO Router Botnet C2 Proxy', 'PowerShell Execution', 'WMI Lateral Spread'],
    activeCampaigns: 'Strategic pre-positioning across US INDOPACOM critical infrastructure nodes',
    threatLevel: 'critical',
    cveExploited: ['CVE-2023-4966', 'CVE-2023-2868', 'CVE-2024-21887']
  },
  {
    id: 'actor-sandworm',
    name: 'Sandworm (Russian GRU Unit 74455)',
    originCountry: 'Russia',
    aliases: ['BlackEnergy Group', 'TeleBots', 'Voodoo Bear', 'Seashell Blizzard'],
    firstObserved: 2009,
    primaryTargets: ['energy_grid', 'telecom', 'defense_gov'],
    signatureTactics: ['SCADA HMI Protocol Manipulation', 'Industrial Wiper Malware', 'KillDisk', 'Satellite Firmware Corruption'],
    activeCampaigns: 'Active kinetic-cyber hybrid warfare against Ukrainian and European power grids',
    threatLevel: 'critical',
    cveExploited: ['CVE-2017-0144', 'CVE-2015-5374', 'CVE-2022-26925']
  },
  {
    id: 'actor-lazarus',
    name: 'Lazarus Group (HIDDEN COBRA / DPRK)',
    originCountry: 'North Korea',
    aliases: ['Zinc', 'Guardians of Peace', 'APT38', 'Diamond Sleet'],
    firstObserved: 2009,
    primaryTargets: ['finance', 'defense_gov', 'healthcare'],
    signatureTactics: ['Cryptocurrency Exchange Theft', 'EternalBlue Worm Propagation', 'Destover Wiping', 'Spear-phishing Backdoors'],
    activeCampaigns: 'Funding regime weapons programs via DeFi cross-chain bridge exploits and ransomware',
    threatLevel: 'critical',
    cveExploited: ['CVE-2017-0144', 'CVE-2021-44228', 'CVE-2023-4863']
  },
  {
    id: 'actor-fancy-bear',
    name: 'Fancy Bear (APT28 / GRU Unit 26165)',
    originCountry: 'Russia',
    aliases: ['Sofacy', 'Strontium', 'Sednit', 'Forest Blizzard'],
    firstObserved: 2004,
    primaryTargets: ['defense_gov', 'telecom', 'energy_grid'],
    signatureTactics: ['Credential Harvesting', 'Cisco Router Backdoors', 'X-Agent Implant', 'Kubernetes Cluster Hijacking'],
    activeCampaigns: 'NATO defense ministry exfiltration and European satellite communications surveillance',
    threatLevel: 'high',
    cveExploited: ['CVE-2023-23397', 'CVE-2022-30190', 'CVE-2020-0688']
  },
  {
    id: 'actor-lockbit',
    name: 'LockBit Ransomware Syndicate',
    originCountry: 'Transnational / Eastern Europe',
    aliases: ['LockBit 3.0', 'LockBit Black', 'Bitwise Spider'],
    firstObserved: 2019,
    primaryTargets: ['healthcare', 'finance', 'transportation', 'energy_grid'],
    signatureTactics: ['StealBit High-Speed Exfiltration', 'Volume Shadow Copy Purging', 'Double Extortion', 'Affiliate Network Orchestration'],
    activeCampaigns: 'Automated corporate extortion targeting healthcare systems and regional utilities',
    threatLevel: 'high',
    cveExploited: ['CVE-2023-4966', 'CVE-2023-38831', 'CVE-2021-34527']
  }
];

// Target critical infrastructure locations across North America and Global Nodes
const HIGH_VALUE_TARGETS: Array<{
  name: string;
  sector: TargetSector;
  coords: [number, number];
  city: string;
  country: string;
  countryCode: string;
}> = [
  { name: 'ERCOT Load Dispatch Center', sector: 'energy_grid', coords: [-97.4831, 30.5083], city: 'Taylor, TX', country: 'United States', countryCode: 'US' },
  { name: 'PJM Interconnection Valley Forge', sector: 'energy_grid', coords: [-75.4349, 40.1064], city: 'Audubon, PA', country: 'United States', countryCode: 'US' },
  { name: 'Palo Verde Nuclear Generating Station', sector: 'nuclear_scada', coords: [-112.8677, 33.3963], city: 'Tonopah, AZ', country: 'United States', countryCode: 'US' },
  { name: 'Hoover Dam SCADA Control Complex', sector: 'water_dam', coords: [-114.7377, 36.0161], city: 'Boulder City, NV', country: 'United States', countryCode: 'US' },
  { name: 'Ashburn Data Center Alley Backbone', sector: 'cloud_backbone', coords: [-77.4874, 39.0438], city: 'Ashburn, VA', country: 'United States', countryCode: 'US' },
  { name: 'New York Stock Exchange Core Switch', sector: 'finance', coords: [-74.0113, 40.7069], city: 'New York, NY', country: 'United States', countryCode: 'US' },
  { name: 'US INDOPACOM Naval Base Guam', sector: 'defense_gov', coords: [144.6533, 13.4443], city: 'Apra Harbor, GU', country: 'United States', countryCode: 'US' },
  { name: 'Port of Los Angeles Automated Terminal', sector: 'transportation', coords: [-118.2610, 33.7432], city: 'San Pedro, CA', country: 'United States', countryCode: 'US' },
  { name: 'Atlanta CDC Pandemic Ops Center', sector: 'healthcare', coords: [-84.3245, 33.7990], city: 'Atlanta, GA', country: 'United States', countryCode: 'US' },
  { name: 'Colonial Pipeline Pump Station 1', sector: 'energy_grid', coords: [-94.1265, 30.0861], city: 'Beaumont, TX', country: 'United States', countryCode: 'US' },
  { name: 'Grand Coulee Hydroelectric Dam', sector: 'water_dam', coords: [-118.9814, 47.9575], city: 'Grand Coulee, WA', country: 'United States', countryCode: 'US' },
  { name: 'Equinix NY4 Secaucus Exchange', sector: 'telecom', coords: [-74.0565, 40.7895], city: 'Secaucus, NJ', country: 'United States', countryCode: 'US' },
  { name: 'Johns Hopkins Hospital Health Network', sector: 'healthcare', coords: [-76.5928, 39.2975], city: 'Baltimore, MD', country: 'United States', countryCode: 'US' },
  { name: 'Federal Reserve Bank of Chicago', sector: 'finance', coords: [-87.6324, 41.8789], city: 'Chicago, IL', country: 'United States', countryCode: 'US' },
  { name: 'NORAD Cheyenne Mountain Bunker', sector: 'defense_gov', coords: [-104.8466, 38.7442], city: 'Colorado Springs, CO', country: 'United States', countryCode: 'US' },
  { name: 'Vandenberg Space Force Launch Ops', sector: 'defense_gov', coords: [-120.5724, 34.7420], city: 'Lompoc, CA', country: 'United States', countryCode: 'US' }
];

// Origin nodes representing major botnet command hubs, bulletproof hosters, and nation-state centers
const ATTACK_ORIGINS: Array<{
  country: string;
  countryCode: string;
  city: string;
  coords: [number, number];
  asn: string;
}> = [
  { country: 'Russia', countryCode: 'RU', city: 'Saint Petersburg', coords: [30.3351, 59.9343], asn: 'AS44050 (PeterHost)' },
  { country: 'Russia', countryCode: 'RU', city: 'Moscow', coords: [37.6173, 55.7558], asn: 'AS12389 (Rostelecom)' },
  { country: 'China', countryCode: 'CN', city: 'Shanghai', coords: [121.4737, 31.2304], asn: 'AS4134 (Chinanet)' },
  { country: 'China', countryCode: 'CN', city: 'Beijing', coords: [116.4074, 39.9042], asn: 'AS4808 (CNCGroup)' },
  { country: 'North Korea', countryCode: 'KP', city: 'Pyongyang', coords: [125.7625, 39.0392], asn: 'AS131279 (Star Joint)' },
  { country: 'Iran', countryCode: 'IR', city: 'Tehran', coords: [51.3890, 35.6892], asn: 'AS48159 (Telecommunication Co of Iran)' },
  { country: 'Seychelles', countryCode: 'SC', city: 'Victoria', coords: [55.4513, -4.6191], asn: 'AS200052 (Bulletproof Transit)' },
  { country: 'Panama', countryCode: 'PA', city: 'Panama City', coords: [-79.5197, 8.9824], asn: 'AS52233 (Offshore Relay)' },
  { country: 'Netherlands', countryCode: 'NL', city: 'Amsterdam', coords: [4.9041, 52.3676], asn: 'AS1103 (SURFnet)' },
  { country: 'Romania', countryCode: 'RO', city: 'Bucharest', coords: [26.1025, 44.4268], asn: 'AS9050 (CyberNet)' },
  { country: 'Brazil', countryCode: 'BR', city: 'São Paulo', coords: [-46.6333, -23.5505], asn: 'AS28573 (Claro Brasil)' }
];

const ATTACK_VECTORS: AttackVector[] = [
  'ddos', 'ransomware', 'scada_ot', 'zero_day', 'apt_espionage', 
  'satellite_jam', 'supply_chain', 'wiper', 'credential_stuffing', 'bgp_hijack'
];

const MITRE_TACTICS: Record<AttackVector, string[]> = {
  ddos: ['T1498 (Network DoS)', 'T1499 (Endpoint DoS)', 'T1496 (Resource Hijacking)'],
  ransomware: ['T1486 (Data Encrypted for Impact)', 'T1078 (Valid Accounts)', 'T1490 (Inhibit Recovery)'],
  scada_ot: ['T0855 (Unauthorized Command)', 'T0831 (Manipulation of Control)', 'T0836 (Modify Parameter)'],
  zero_day: ['T1212 (Exploitation for Credential Access)', 'T1190 (Exploit Public-Facing App)'],
  apt_espionage: ['T1059 (Command & Scripting)', 'T1003 (OS Credential Dumping)', 'T1071 (Application Layer C2)'],
  satellite_jam: ['T1495 (Firmware Corruption)', 'T1498 (RF Jamming / Uplink Flood)'],
  supply_chain: ['T1195 (Supply Chain Compromise)', 'T1574 (Hijack Execution Flow)'],
  wiper: ['T1561.002 (Disk Structure Wipe)', 'T1561.001 (Disk Content Wipe)'],
  credential_stuffing: ['T1110 (Brute Force Password Spray)', 'T1078 (Valid Accounts)'],
  bgp_hijack: ['T1584.004 (BGP Hijacking Route Leak)', 'T1557 (Adversary-in-the-Middle)']
};

const CVES: string[] = [
  'CVE-2024-21887 (Ivanti Connect Secure)',
  'CVE-2023-4966 (Citrix Bleed)',
  'CVE-2024-1709 (ScreenConnect Auth Bypass)',
  'CVE-2023-2868 (Barracuda ESG Injection)',
  'CVE-2024-3400 (PAN-OS GlobalProtect)',
  'CVE-2023-34362 (MOVEit Transfer SQLi)',
  'CVE-2023-20198 (Cisco IOS XE Web UI)',
  'CVE-2024-27198 (TeamCity Auth Bypass)',
  'CVE-2022-26134 (Confluence OGNL Pre-Auth RCE)',
  'CVE-2021-44228 (Log4j JNDI RCE)'
];

// Helper: Generates a random IP address based on country code
function generateRealisticIp(countryCode: string): string {
  const prefixMap: Record<string, number[]> = {
    RU: [95, 178, 188, 194],
    CN: [111, 114, 120, 222],
    KP: [175, 210],
    IR: [2, 5, 31, 91],
    US: [12, 23, 64, 198],
    NL: [80, 82, 145],
    RO: [86, 92, 188],
    BR: [177, 187, 189],
    SC: [154, 197],
    PA: [190, 201]
  };
  const prefixes = prefixMap[countryCode] || [185, 192, 203];
  const p1 = prefixes[Math.floor(Math.random() * prefixes.length)];
  const p2 = Math.floor(Math.random() * 254) + 1;
  const p3 = Math.floor(Math.random() * 254) + 1;
  const p4 = Math.floor(Math.random() * 254) + 1;
  return `${p1}.${p2}.${p3}.${p4}`;
}

let attackCounter = 1000;

// Generate a realistic live cyber attack
export function generateLiveAttack(): LiveCyberAttack {
  attackCounter++;
  const origin = ATTACK_ORIGINS[Math.floor(Math.random() * ATTACK_ORIGINS.length)];
  const target = HIGH_VALUE_TARGETS[Math.floor(Math.random() * HIGH_VALUE_TARGETS.length)];
  const vector = ATTACK_VECTORS[Math.floor(Math.random() * ATTACK_VECTORS.length)];
  
  // Slight jitter around origin and target coordinates so multiple lines don't stack perfectly
  const originJitter: [number, number] = [
    origin.coords[0] + (Math.random() - 0.5) * 1.5,
    origin.coords[1] + (Math.random() - 0.5) * 1.5
  ];
  const targetJitter: [number, number] = [
    target.coords[0] + (Math.random() - 0.5) * 0.4,
    target.coords[1] + (Math.random() - 0.5) * 0.4
  ];

  const severities: CyberAttackSeverity[] = ['low', 'medium', 'high', 'critical'];
  const severityWeights = [0.15, 0.45, 0.30, 0.10];
  let rand = Math.random();
  let severityIndex = 0;
  for (let i = 0; i < severityWeights.length; i++) {
    if (rand < severityWeights[i]) {
      severityIndex = i;
      break;
    }
    rand -= severityWeights[i];
  }
  const severity = severities[severityIndex];

  const bandwidth = vector === 'ddos' 
    ? +(Math.random() * 450 + 50).toFixed(1)
    : +(Math.random() * 12 + 0.2).toFixed(2);

  const tactics = MITRE_TACTICS[vector];
  const tactic = tactics[Math.floor(Math.random() * tactics.length)];
  const cve = Math.random() > 0.4 ? CVES[Math.floor(Math.random() * CVES.length)] : undefined;

  const ports = vector === 'scada_ot' 
    ? ['502/TCP (Modbus)', '20000/TCP (DNP3)', '102/TCP (Siemens S7)', '44818/TCP (EtherNet/IP)']
    : vector === 'ddos'
    ? ['53/UDP (DNS Flood)', '80/TCP (HTTP)', '443/TCP (HTTPS)', '123/UDP (NTP Amp)']
    : ['445/TCP (SMB)', '3389/TCP (RDP)', '443/TCP (Reverse Shell)', '22/TCP (SSH)'];
  const port = ports[Math.floor(Math.random() * ports.length)];

  return {
    id: `attack-${Date.now()}-${attackCounter}`,
    timestamp: new Date().toISOString(),
    originCountry: origin.country,
    originCountryCode: origin.countryCode,
    originCity: origin.city,
    originCoords: originJitter,
    originIp: generateRealisticIp(origin.countryCode),
    originAsn: origin.asn,
    targetCountry: target.country,
    targetCountryCode: target.countryCode,
    targetCity: target.city,
    targetSector: target.sector,
    targetCoords: targetJitter,
    targetEntity: target.name,
    vector,
    severity,
    bandwidthGbps: bandwidth,
    cve,
    mitreTactic: tactic,
    portProtocol: port,
    description: `${vector.toUpperCase()} burst targeting ${target.name} via ${port} with ${bandwidth} Gbps load.`
  };
}

// Great Circle / Parabolic Ballistic Trajectory Line Generator
// Creates a multi-segment GeoJSON LineString connecting attacker origin to victim target with an arc apex
export function generateBallisticArcCoordinates(
  origin: [number, number],
  target: [number, number],
  numSegments: number = 30
): number[][] {
  const [lon1, lat1] = origin;
  const [lon2, lat2] = target;

  const points: number[][] = [];
  const dLon = lon2 - lon1;
  const dLat = lat2 - lat1;
  const distance = Math.sqrt(dLon * dLon + dLat * dLat);

  // Perpendicular offset normal to the chord for arc curvature
  // Invert normal or clamp based on direction to create consistent curved arcs
  const midLon = (lon1 + lon2) / 2;
  const midLat = (lat1 + lat2) / 2;
  
  // Altitude / latitude lift: lift towards the pole
  const liftFactor = Math.min(25, distance * 0.22);
  const perpLat = liftFactor * (dLon > 0 ? 1 : -1) * (midLat > 0 ? 0.7 : -0.7);

  for (let i = 0; i <= numSegments; i++) {
    const t = i / numSegments;
    // Linear interpolation baseline
    const currLon = lon1 + t * dLon;
    const currLat = lat1 + t * dLat;

    // Parabolic arc displacement: 4 * t * (1 - t) reaches 1.0 at t = 0.5
    const parabolicWeight = 4 * t * (1 - t);
    const elevatedLat = currLat + parabolicWeight * perpLat;

    points.push([+currLon.toFixed(4), +elevatedLat.toFixed(4)]);
  }

  return points;
}

// Severity Color Palettes
export const SEVERITY_COLORS: Record<CyberAttackSeverity, string> = {
  low: '#22c55e',       // emerald
  medium: '#38bdf8',    // sky blue
  high: '#f59e0b',      // amber / orange
  critical: '#ef4444'   // red pulse
};

export const SECTOR_ICONS: Record<TargetSector, string> = {
  energy_grid: '⚡',
  water_dam: '💧',
  telecom: '📡',
  healthcare: '🏥',
  defense_gov: '🛡️',
  finance: '🏦',
  nuclear_scada: '☢️',
  transportation: '🚢',
  cloud_backbone: '☁️'
};

export const SECTOR_LABELS: Record<TargetSector, string> = {
  energy_grid: 'Energy Grid & Substation',
  water_dam: 'Water Supply & Dams',
  telecom: 'Telecommunications & Fiber',
  healthcare: 'Healthcare & Hospital',
  defense_gov: 'Defense & Government',
  finance: 'Financial Markets & Banking',
  nuclear_scada: 'Nuclear & Industrial SCADA',
  transportation: 'Maritime, Rail & Pipeline',
  cloud_backbone: 'Cloud & Hyperscale Data'
};

// Generates GeoJSON FeatureCollection for ballistic attack arcs
export function generateCyberAttackArcsGeoJson(attacks: LiveCyberAttack[]): GeoJSON.FeatureCollection<GeoJSON.LineString> {
  const features: GeoJSON.Feature<GeoJSON.LineString>[] = attacks.map((attack) => {
    const coords = generateBallisticArcCoordinates(attack.originCoords, attack.targetCoords, 24);
    return {
      type: 'Feature',
      id: attack.id,
      geometry: {
        type: 'LineString',
        coordinates: coords
      },
      properties: {
        id: attack.id,
        vector: attack.vector,
        severity: attack.severity,
        color: SEVERITY_COLORS[attack.severity],
        bandwidthGbps: attack.bandwidthGbps,
        targetSector: attack.targetSector,
        targetEntity: attack.targetEntity,
        originCountry: attack.originCountry,
        portProtocol: attack.portProtocol,
        cve: attack.cve || 'N/A'
      }
    };
  });

  return {
    type: 'FeatureCollection',
    features
  };
}

// Generates GeoJSON FeatureCollection for attack origins
export function generateCyberAttackOriginsGeoJson(attacks: LiveCyberAttack[]): GeoJSON.FeatureCollection<GeoJSON.Point> {
  const features: GeoJSON.Feature<GeoJSON.Point>[] = attacks.map((attack) => ({
    type: 'Feature',
    id: `origin-${attack.id}`,
    geometry: {
      type: 'Point',
      coordinates: attack.originCoords
    },
    properties: {
      id: attack.id,
      country: attack.originCountry,
      city: attack.originCity,
      ip: attack.originIp,
      asn: attack.originAsn,
      severity: attack.severity,
      color: SEVERITY_COLORS[attack.severity]
    }
  }));

  return {
    type: 'FeatureCollection',
    features
  };
}

// Generates GeoJSON FeatureCollection for active victim targets
export function generateCyberAttackTargetsGeoJson(attacks: LiveCyberAttack[]): GeoJSON.FeatureCollection<GeoJSON.Point> {
  const features: GeoJSON.Feature<GeoJSON.Point>[] = attacks.map((attack) => ({
    type: 'Feature',
    id: `target-${attack.id}`,
    geometry: {
      type: 'Point',
      coordinates: attack.targetCoords
    },
    properties: {
      id: attack.id,
      entity: attack.targetEntity,
      city: attack.targetCity,
      sector: attack.targetSector,
      sectorIcon: SECTOR_ICONS[attack.targetSector] || '🎯',
      severity: attack.severity,
      color: SEVERITY_COLORS[attack.severity],
      vector: attack.vector,
      bandwidthGbps: attack.bandwidthGbps
    }
  }));

  return {
    type: 'FeatureCollection',
    features
  };
}

// Generates GeoJSON FeatureCollection for historical landmark cyber incident dossiers
export function generateHistoricalIncidentsGeoJson(incidents: HistoricalCyberIncident[] = HISTORICAL_CYBER_INCIDENTS): GeoJSON.FeatureCollection<GeoJSON.Point> {
  const features: GeoJSON.Feature<GeoJSON.Point>[] = incidents.map((inc) => ({
    type: 'Feature',
    id: inc.id,
    geometry: {
      type: 'Point',
      coordinates: inc.targetCoords
    },
    properties: {
      id: inc.id,
      name: inc.name,
      year: inc.year,
      dateStr: inc.dateStr,
      targetEntity: inc.targetEntity,
      targetSector: inc.targetSector,
      sectorIcon: SECTOR_ICONS[inc.targetSector] || '🏛️',
      attackerGroup: inc.attackerGroup,
      attackerCountry: inc.attackerCountry,
      vector: inc.vector,
      cve: inc.cve || 'N/A',
      impactSummary: inc.impactSummary,
      estimatedDamageUsd: inc.estimatedDamageUsd,
      blastRadiusMiles: inc.blastRadiusMiles,
      color: inc.severity === 'critical' ? '#ef4444' : '#f59e0b',
      severity: inc.severity
    }
  }));

  return {
    type: 'FeatureCollection',
    features
  };
}

// State container & telemetry stream controller
export class CyberAttackSentinelStream {
  private activeAttacks: LiveCyberAttack[] = [];
  private maxActive: number = 45;
  private timer: ReturnType<typeof setInterval> | null = null;
  private listeners: Array<(attacks: LiveCyberAttack[]) => void> = [];
  private pollingRateMs: number = 5000;

  constructor() {
    // Pre-populate with realistic baseline attacks
    for (let i = 0; i < 20; i++) {
      this.activeAttacks.push(generateLiveAttack());
    }
  }

  public start(rateMs: number = this.pollingRateMs) {
    this.pollingRateMs = rateMs;
    this.stop();
    this.timer = setInterval(() => {
      this.tick();
    }, this.pollingRateMs);
  }

  public stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  public setPollingRate(rateMs: number) {
    this.pollingRateMs = rateMs;
    if (this.timer) {
      this.start(rateMs);
    }
  }

  public getPollingRate(): number {
    return this.pollingRateMs;
  }

  public isRunning(): boolean {
    return this.timer !== null;
  }

  public getAttacks(): LiveCyberAttack[] {
    return [...this.activeAttacks];
  }

  public subscribe(cb: (attacks: LiveCyberAttack[]) => void): () => void {
    this.listeners.push(cb);
    cb(this.getAttacks());
    if (typeof window !== 'undefined' && !this.timer) {
      this.start(this.pollingRateMs);
    }
    return () => {
      this.listeners = this.listeners.filter(l => l !== cb);
      if (this.listeners.length === 0) {
        this.stop();
      }
    };
  }

  private tick() {
    if (this.listeners.length === 0) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;

    // Generate 1-3 new attacks
    const count = Math.floor(Math.random() * 3) + 1;
    const newAttacks: LiveCyberAttack[] = [];
    for (let i = 0; i < count; i++) {
      newAttacks.push(generateLiveAttack());
    }

    // Keep within max window
    this.activeAttacks = [...newAttacks, ...this.activeAttacks].slice(0, this.maxActive);
    this.notify();
  }

  private notify() {
    const data = this.getAttacks();
    this.listeners.forEach(cb => {
      try {
        cb(data);
      } catch (e) {
        console.error('Error in cyber attack listener:', e);
      }
    });
  }
}

// Global Singleton Instance
let singletonSentinel: CyberAttackSentinelStream | null = null;
export function getCyberAttackSentinel(): CyberAttackSentinelStream {
  if (!singletonSentinel) {
    singletonSentinel = new CyberAttackSentinelStream();
  }
  return singletonSentinel;
}
