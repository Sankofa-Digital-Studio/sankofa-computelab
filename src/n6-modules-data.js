export const N6_MODULES_STORAGE_KEY = 'sankofa-n6-modules-v1'

export const N6_FILTERS = [
  { id: 'all', label: 'All N6 Modules', match: () => true },
  { id: 'mod2-3', label: 'Mod 2–3 · Formulas & Info Sys', match: (m) => m.group === 'mod2-3' },
  { id: 'mod4', label: 'Mod 4 · System Software Sim', match: (m) => m.group === 'mod4' },
  { id: 'mod5', label: 'Mod 5 · Viruses & Security', match: (m) => m.group === 'mod5' },
  { id: 'capstone', label: 'Integration & 200-Mark Prep', match: (m) => m.group === 'capstone' },
]

const RAW_N6_MODULES = [
  {
    id: 'n6-mod2-formulas',
    section: 'Mod 2',
    group: 'mod2-3',
    wave: 'wave1',
    title: 'Formula Decision Ladder & Workbook Recovery',
    summary: 'Financial functions (PMT/FV), inclusive boundary tests, exact lookup control, and workbook leak correction.',
    readinessTag: 'EXCEL_FUNCTIONS · N6 Mod 2',
    examTrap: 'Dividing annual rate by 12 and adjusting nper (years * 12) in PMT/FV are mandatory before formatting. Display decimals never replace ROUND().',
    contrasts: [
      {
        title: 'PMT vs FV Arguments',
        wrong: '=PMT(C2, C3, C4) passing annual interest rate directly with monthly instalments',
        right: '=PMT(C2/12, C3*12, -C4) aligning monthly rate and periods, with PV sign matching cashflow',
      },
      {
        title: 'Approximate vs Exact Lookup',
        wrong: '=VLOOKUP(B4, Rates, 2) omitting FALSE/0 on unsorted student or client IDs',
        right: '=VLOOKUP(B4, $F$2:$G$15, 2, FALSE) or XLOOKUP exact match, preserving visible exceptions on missing keys',
      },
    ],
    workedExample: {
      scenario: 'Loan facility R85,000 at 10.5% p.a. over 4 years paid monthly. Classify threshold >=72 as "Distinction", >=50 as "Pass", else "Resit".',
      steps: [
        '1. Convert annual rate and term: rate = RateCell/12, nper = YearsCell*12.',
        '2. Anchor fixed table array with $ (e.g. $F$2:$G$10) before copying down rows.',
        '3. Check boundaries at 71 (Pass), 72 (Distinction), 49 (Resit), 50 (Pass) using ordered nested IFs.',
        '4. Upload completed .xlsx to MS Office Inspector to verify changed-fact dynamic recalculation.',
      ],
    },
    quickCheck: [
      {
        id: 'n6m2-q1',
        prompt: 'Annual interest is stored in cell B2 (12%) and loan term in years is in B3 (5). Which PMT call computes monthly repayment accurately?',
        options: ['=PMT(B2/12, B3*12, -B4)', '=PMT(B2, B3, B4)', '=PMT(B2*12, B3/12, B4)', '=FV(B2, B3, B4)'],
        correctIndex: 0,
        leak: 'EXCEL_FUNCTIONS',
        rationale: 'PMT requires periodic rate (annual/12) and total payment periods (years*12).',
      },
      {
        id: 'n6m2-q2',
        prompt: 'Why should missing lookup codes stay visibly flagged instead of hiding them silently with =IFERROR(formula, "")?',
        options: [
          'Visible exception flags protect audit integrity and expose invalid keys before handover',
          'IFERROR deletes worksheet columns automatically',
          'Blank cells count as distinction marks in Excel',
          'VLOOKUP cannot return text strings',
        ],
        correctIndex: 0,
        leak: 'VERIFICATION_DISCIPLINE',
        rationale: 'Silent error masking hides corrupted master keys during management handover verification.',
      },
      {
        id: 'n6m2-q3',
        prompt: 'What proves a learner understands the formula decision ladder rather than memorising one sheet?',
        options: [
          'Selecting the function matching the instruction verb, verifying output under changed input values, and checking cell evidence',
          'Typing final numbers manually with R currency formatting',
          'Deleting helper tables after calculating',
          'Locking print orientation before entering formulas',
        ],
        correctIndex: 0,
        leak: 'INSTRUCTION_CONTROL',
        rationale: 'N6 formula mastery checks method choice, $ referencing, and changed-fact response.',
      },
    ],
    evidenceTask: {
      title: 'Practical Evidence: Audited N6 Formula Workbook (.xlsx)',
      prompt: 'Build or update an N6 workbook using PMT/FV, exact lookup with $, and boundary IF rules; upload it here for server rubric + changed-fact inspection.',
      checklist: [
        { id: 'c1', label: 'Rate (/12) and nper (*12) aligned cleanly' },
        { id: 'c2', label: 'Fixed lookup/threshold cells locked with $' },
        { id: 'c3', label: 'Tested boundary values (49/50, 71/72) and uploaded .xlsx' },
      ],
    },
  },
  {
    id: 'n6-mod3-infosys',
    section: 'Mod 3',
    group: 'mod2-3',
    wave: 'wave1',
    title: 'Information Systems Answer Engine',
    summary: 'Structured N6 Module 3 reasoning linking system types (TPS/MIS/DSS), cloud collaboration, and scenario operational impact.',
    readinessTag: 'THEORY_EXPLANATION · N6 Mod 3',
    examTrap: 'Naming an acronym (TPS, MIS, DSS, ERP) without tying it to the decision maker and scenario clue drops full justification marks.',
    contrasts: [
      {
        title: 'TPS vs MIS vs DSS',
        wrong: 'Explaining only "MIS gives information to business"',
        right: 'TPS captures daily routine transactions; MIS summarises scheduled exception reports for middle managers; DSS models what-if strategic decisions',
      },
      {
        title: 'Cloud Collaboration Accountability',
        wrong: 'Claiming cloud storage removes backup or access needs',
        right: 'Specify shared permissions (view vs edit), version history rollback, and sync verification across campus/remote users',
      },
    ],
    workedExample: {
      scenario: 'A regional college tracks daily student fee receipts at reception, summarises monthly arrears per campus, and forecasts next year lab staffing under fee scenarios.',
      steps: [
        '1. Identify level: daily fee capture = TPS; monthly arrears summary = MIS; staffing what-if forecast = DSS.',
        '2. Anchor each choice directly to its clue ("daily receipts", "monthly summary", "forecast scenarios").',
        '3. State one operational safeguard (validation at input + role-based access control).',
      ],
    },
    quickCheck: [
      {
        id: 'n6m3-q1',
        prompt: 'A manager asks a system to model "What happens to net surplus if lab fees rise 6% and electricity rises 12%?". Which system role fits best?',
        options: [
          'Decision Support System (DSS) for semi-structured what-if modelling',
          'Batch Print Spooler',
          'Mail Merge Recipient List',
          'CMOS BIOS setup utility',
        ],
        correctIndex: 0,
        leak: 'THEORY_EXPLANATION',
        rationale: 'DSS specialises in interactive scenario/what-if planning rather than routine receipt capture.',
      },
      {
        id: 'n6m3-q2',
        prompt: 'Which Module 3 response pattern earns full lecturer marks in theory answers?',
        options: [
          'System/Concept + Scenario Clue + Operational Impact or Safeguard',
          'Single-word acronym list with no scenario reference',
          'Copying unrelated definitions from Module 1',
          'Skipping why the concept helps the organisation',
        ],
        correctIndex: 0,
        leak: 'THEORY_EXPLANATION',
        rationale: 'N6 Module 3 Answer Engine rewards cause, scenario link, and measurable operational consequence.',
      },
      {
        id: 'n6m3-q3',
        prompt: 'What is the biggest operational risk when multiple staff edit a shared cloud workbook simultaneously without permission controls?',
        options: [
          'Conflicting overwrites or accidental formula deletion without clear role permissions and version history review',
          'Lower monitor screen resolution',
          'Higher CPU clock speed',
          'Permanent conversion to .txt format',
        ],
        correctIndex: 0,
        leak: 'CLOUD_COLLAB',
        rationale: 'Cloud collaboration still demands role permissions and version tracking.',
      },
    ],
    evidenceTask: {
      title: 'Practical Evidence: Scenario-Linked Info Systems Brief',
      prompt: 'Write a 3-part TPS/MIS/DSS scenario justification or upload a structured Word brief checking headings and page layout.',
      checklist: [
        { id: 'c1', label: 'Separated TPS, MIS, and DSS by decision level' },
        { id: 'c2', label: 'Linked every answer to a concrete scenario clue' },
        { id: 'c3', label: 'Included one access/backup safeguard' },
      ],
    },
  },
  {
    id: 'n6-mod4a-commands',
    section: 'Mod 4A',
    group: 'mod4',
    wave: 'wave1',
    title: 'System Software Command Simulator (DOS / CLI)',
    summary: 'Command selection, syntax precision (switches & wildcards), and pre-execution consequence checking.',
    readinessTag: 'INSTRUCTION_CONTROL · N6 Mod 4',
    examTrap: 'Never confuse DEL/RD/FORMAT destructive commands with non-destructive inspection or COPY/XCOPY/MOVE commands—read switches (/S, /P, /W) carefully.',
    contrasts: [
      {
        title: 'DIR /S vs DIR /W vs MD',
        wrong: 'Using DIR alone when the question asks to list subdirectories too, or typing MD when listing files',
        right: 'DIR /S traverses subdirectories; DIR /W displays wide layout; DIR /P pauses page by page; MD/MKDIR creates a folder',
      },
      {
        title: 'COPY vs XCOPY /E vs MOVE',
        wrong: 'Using MOVE when instructed to keep backups in the original folder',
        right: 'COPY preserves source and duplicates files; XCOPY /E (or /S) copies directory trees; MOVE transfers and removes source',
      },
    ],
    workedExample: {
      scenario: 'Task: Copy all .xlsx reports from C:\\N6\\Work into D:\\Backup\\Excel, keeping originals untouched, and set Read-Only on the copied archive.',
      steps: [
        '1. Read verb: "Copy" (never MOVE/DEL). Filter: *.xlsx wildcard.',
        '2. Ensure destination directory exists: MD D:\\Backup\\Excel (if absent).',
        '3. Execute COPY C:\\N6\\Work\\*.xlsx D:\\Backup\\Excel\\',
        '4. Protect copies: ATTRIB +R D:\\Backup\\Excel\\*.xlsx and run DIR D:\\Backup\\Excel to verify.',
      ],
    },
    quickCheck: [
      {
        id: 'n6m4a-q1',
        prompt: 'You need to view every .DOCX file inside C:\\Campus AND all nested subfolders without deleting anything. Which command is accurate?',
        options: ['DIR C:\\Campus\\*.DOCX /S', 'DEL C:\\Campus\\*.DOCX /S', 'FORMAT C:\\Campus', 'RD C:\\Campus /S'],
        correctIndex: 0,
        leak: 'INSTRUCTION_CONTROL',
        rationale: 'DIR lists files safely; the /S switch includes all subdirectories while *.DOCX filters extensions.',
      },
      {
        id: 'n6m4a-q2',
        prompt: 'Before deleting an old folder with RD OldArchive, why must a careful operator inspect its contents first?',
        options: [
          'Removing a non-empty or wrong directory can destroy source files required for downstream marks',
          'RD automatically prints all documents inside the folder',
          'RD converts .xlsx files into .csv files',
          'RD unlocks read-only attributes permanently',
        ],
        correctIndex: 0,
        leak: 'INSTRUCTION_CONTROL',
        rationale: 'Command consequence checking rejects destructive actions before verifying target paths.',
      },
      {
        id: 'n6m4a-q3',
        prompt: 'Which ATTRIB switch marks important template files Read-Only so edits require saving under a new copy name?',
        options: ['+R', '-H', '/W', '/P'],
        correctIndex: 0,
        leak: 'FILE_MGMT',
        rationale: 'ATTRIB +R sets the Read-Only attribute (+R adds read-only, -R removes it).',
      },
    ],
    evidenceTask: {
      title: 'Practical Evidence: Command Decision & Consequence Log',
      prompt: 'Record 4 exam-pattern commands with target folder, switch purpose, and safer verification step.',
      checklist: [
        { id: 'c1', label: 'Identified command verb and wildcards accurately' },
        { id: 'c2', label: 'Verified non-destructive source preservation (COPY vs MOVE)' },
        { id: 'c3', label: 'Stated post-command DIR/check step to verify output' },
      ],
    },
  },
  {
    id: 'n6-mod4b-sysadmin',
    section: 'Mod 4B',
    group: 'mod4',
    wave: 'wave1',
    title: 'OS Utilities, Spooling, Drivers & Resource Management',
    summary: 'System software roles bridging hardware, print queues, virtual memory, fragmentation, and safe OS troubleshooting.',
    readinessTag: 'THEORY_RECALL · N6 Mod 4',
    examTrap: 'Confusing Disk Cleanup (deletes temporary junk files safely) with Disk Formatting (wipes the entire file system) costs critical safety marks.',
    contrasts: [
      {
        title: 'Print Spooling vs Device Driver',
        wrong: 'Claiming the printer driver physically prints faster without explaining software queues',
        right: 'Spooling buffers print jobs on disk/queue so users continue working; Driver translates OS commands into hardware-specific signals',
      },
      {
        title: 'Disk Cleanup vs Defragment / TRIM vs Format',
        wrong: 'Recommending FORMAT C: to fix a slow workstation',
        right: 'Disk Cleanup frees temp files; Defragment (HDD) / Optimise-TRIM (SSD) improves block access; Format erases the partition',
      },
    ],
    workedExample: {
      scenario: 'A lab PC prints blank characters to a new laser printer and freezes when 4 large spreadsheets stay open simultaneously.',
      steps: [
        '1. Garbled/blank print output with working USB cable -> check/install the matching Printer Driver and inspect Print Spooler queue.',
        '2. Slow multi-app switching on low RAM -> heavy paging to Virtual Memory (pagefile) on slower disk.',
        '3. Safe first fix: close unused apps in Task Manager, verify RAM usage, and avoid wiping user files via Format.',
      ],
    },
    quickCheck: [
      {
        id: 'n6m4b-q1',
        prompt: 'A user prints 3 long PDFs and immediately switches back to Excel while pages finish printing in the background. Which OS mechanism handles the queue?',
        options: ['Print spooling (disk print buffer queue)', 'BIOS POST check', 'Disk formatting', 'Mail Merge'],
        correctIndex: 0,
        leak: 'THEORY_RECALL',
        rationale: 'The print spooler queues print jobs on disk so applications do not block waiting for mechanical printing.',
      },
      {
        id: 'n6m4b-q2',
        prompt: 'Why is running Disk Cleanup safer than formatting when freeing space on an active exam workstation?',
        options: [
          'Disk Cleanup targets temporary/cache files while preserving learner folders and applications; formatting erases data',
          'Disk Cleanup increases physical RAM chips on the motherboard',
          'Formatting backs up files into Word',
          'Disk Cleanup disables antivirus firewalls',
        ],
        correctIndex: 0,
        leak: 'INSTRUCTION_CONTROL',
        rationale: 'Distinguishing non-destructive maintenance from destructive format operations is a core Mod 4 check.',
      },
      {
        id: 'n6m4b-q3',
        prompt: 'What is the role of an OS Device Driver when connecting a new scanner to a lab PC?',
        options: [
          'Translating generic OS instructions into commands the specific hardware scanner understands',
          'Manually typing scanned text into Word',
          'Compressing Excel sheets into ZIP files',
          'Preventing phishing emails in browsers',
        ],
        correctIndex: 0,
        leak: 'THEORY_RECALL',
        rationale: 'A device driver bridges the operating system and hardware device.',
      },
    ],
    evidenceTask: {
      title: 'Practical Evidence: OS Diagnostic & Utility Action Table',
      prompt: 'Document a safe troubleshooting workflow for slow lab performance and print-queue blockage without data loss.',
      checklist: [
        { id: 'c1', label: 'Distinguished spooler vs driver vs virtual memory' },
        { id: 'c2', label: 'Rejected destructive commands (FORMAT/DEL) for live PCs' },
        { id: 'c3', label: 'Included verification step using Task Manager / Disk utility' },
      ],
    },
  },
  {
    id: 'n6-mod5a-viruses',
    section: 'Mod 5A',
    group: 'mod5',
    wave: 'wave1',
    title: 'Malware Classification & Infection Mechanisms',
    summary: 'Precisely differentiating Viruses, Worms, Trojans, Ransomware, Spyware/Keyloggers, and Macro Viruses by propagation & payload.',
    readinessTag: 'COMMUNICATION_THEORY · N6 Mod 5',
    examTrap: 'Writing "a virus is a bad computer thing" or calling self-spreading network malware a Trojan loses full Module 5 classification marks.',
    contrasts: [
      {
        title: 'Virus vs Worm vs Trojan',
        wrong: 'Treating all malware names as interchangeable synonyms',
        right: 'Virus attaches to a host file/macro; Worm self-replicates autonomously across network shares/ports; Trojan disguises malicious payload inside seemingly legitimate software',
      },
      {
        title: 'Macro Virus vs Boot Sector Virus',
        wrong: 'Claiming macro viruses cannot spread through Word/Excel attachments',
        right: 'Macro viruses exploit embedded VBA/macro scripts inside .docm/.xlsm documents; Boot Sector viruses infect disk startup sectors',
      },
    ],
    workedExample: {
      scenario: 'An unpatched lab PC opens a fake "Free PDF Converter.exe" installer; hours later, files across shared lab folders are encrypted with a ransom note.',
      steps: [
        '1. Initial disguise ("Free PDF Converter.exe") = Trojan delivery vector.',
        '2. File encryption + extortion demand = Ransomware payload.',
        '3. Rapid spread across network shares without host documents = Worm-like network propagation or SMB share access.',
      ],
    },
    quickCheck: [
      {
        id: 'n6m5a-q1',
        prompt: 'Which malware type spreads automatically across campus network links without needing a user to open an infected Word or Excel file?',
        options: ['Worm', 'Macro virus inside .docm only', 'Hardware RAM fault', 'Display driver update'],
        correctIndex: 0,
        leak: 'COMMUNICATION_THEORY',
        rationale: 'A worm self-propagates across network connections independently of a host document.',
      },
      {
        id: 'n6m5a-q2',
        prompt: 'Staff receive "Invoice_Macros.xlsm" and are urged to click "Enable Content", triggering malicious VBA code. What threat category is this?',
        options: ['Macro virus', 'Boot sector surge', 'Print spooler overflow', 'Screen burn-in'],
        correctIndex: 0,
        leak: 'THEORY_EXPLANATION',
        rationale: 'Macro viruses embed malicious scripting inside Office macro-enabled documents (.xlsm/.docm).',
      },
      {
        id: 'n6m5a-q3',
        prompt: 'What separates Ransomware from Spyware/Keyloggers in an exam scenario?',
        options: [
          'Ransomware encrypts/locks data for extortion, whereas Spyware/Keyloggers covertly monitor keystrokes and credentials',
          'Ransomware only slows monitor refresh rates',
          'Spyware physically formats DVD disks',
          'Keyloggers compress spreadsheets into ZIP folders',
        ],
        correctIndex: 0,
        leak: 'COMMUNICATION_THEORY',
        rationale: 'Name the exact payload mechanism: encryption/denial vs covert credential/activity capture.',
      },
    ],
    evidenceTask: {
      title: 'Practical Evidence: Scenario Threat Matrix',
      prompt: 'Classify 4 malware scenarios by Threat Name, Delivery/Propagation Mechanism, and Observable Symptom.',
      checklist: [
        { id: 'c1', label: 'Separated Virus, Worm, Trojan, Ransomware, and Keylogger' },
        { id: 'c2', label: 'Cited specific infection vector from each clue' },
        { id: 'c3', label: 'Avoided vague generic phrases ("bad program")' },
      ],
    },
  },
  {
    id: 'n6-mod5b-security',
    section: 'Mod 5B',
    group: 'mod5',
    wave: 'wave1',
    title: 'Technical Wording & Layered Prevention Controls',
    summary: 'Replacing weak slogans ("be safe online") with markable layered controls: patching, MFA, offline 3-2-1 backups, least privilege & firewall rules.',
    readinessTag: 'COMMUNICATION_THEORY · N6 Mod 5',
    examTrap: 'The Module 5 Technical Wording Addendum strictly rejects vague advice like "do not get viruses" or "use the internet carefully"—name concrete technical + procedural controls.',
    contrasts: [
      {
        title: 'Technical Wording Fix',
        wrong: 'Students should be careful when opening emails and keep files safe',
        right: 'Disable Office macros by default (Group Policy), enforce MFA, verify sender domain before opening attachments, and maintain air-gapped offline backups',
      },
      {
        title: 'Online Synced Folder vs Offline Backup',
        wrong: 'Saving the only backup inside the same mapped network drive that ransomware can encrypt',
        right: 'Use 3-2-1 rule with at least one immutable/disconnected offline copy tested periodically via restore checks',
      },
    ],
    workedExample: {
      scenario: 'Weak draft answer: "Use antivirus and don’t click bad things so the company stays safe from hackers." Rewrite to full N6 memo standard.',
      steps: [
        '1. Replace "antivirus": Deploy endpoint anti-malware with automated daily signature updates and real-time heuristic scanning.',
        '2. Replace "don’t click bad things": Conduct staff phishing training + block untrusted macro execution and unverified external executables.',
        '3. Add resilience control: Restrict user accounts via Least Privilege + verify clean offline 3-2-1 backups.',
      ],
    },
    quickCheck: [
      {
        id: 'n6m5b-q1',
        prompt: 'Which answer rewrites "keep backups safe" into markable Module 5 technical language?',
        options: [
          'Maintain a 3-2-1 backup schedule with one disconnected offline/immutable copy verified via periodic test restores',
          'Copy the file onto the same Desktop folder twice',
          'Never turn on the computer during exams',
          'Hope Windows autosave never encounters ransomware',
        ],
        correctIndex: 0,
        leak: 'COMMUNICATION_THEORY',
        rationale: 'An offline or immutable copy stops ransomware from encrypting the backup alongside production data.',
      },
      {
        id: 'n6m5b-q2',
        prompt: 'Why should daily clerical lab accounts run with standard (Least Privilege) rights rather than full local Administrator rights?',
        options: [
          'Standard accounts limit malware/trojans from modifying system files or installing silent drivers workstation-wide',
          'Administrator accounts cannot save Excel spreadsheets',
          'Least privilege speeds up printer ink drying',
          'Standard accounts automatically bypass firewalls',
        ],
        correctIndex: 0,
        leak: 'THEORY_EXPLANATION',
        rationale: 'Least privilege restricts the blast radius if a user runs an infected attachment.',
      },
      {
        id: 'n6m5b-q3',
        prompt: 'If a workstation starts exhibiting ransomware encryption activity in class, which first containment control protects the rest of the network?',
        options: [
          'Immediately disconnect/isolate the affected machine from LAN/Wi-Fi and alert IT/lecturer before restoring from offline backup',
          'Plug in more USB flash drives to copy live encrypted files',
          'Email the infected files to all classmates as a warning',
          'Disable the network firewall permanently',
        ],
        correctIndex: 0,
        leak: 'TIME_DISCIPLINE',
        rationale: 'Network isolation halts lateral propagation across mapped campus shares before clean recovery.',
      },
    ],
    evidenceTask: {
      title: 'Practical Evidence: Technical Wording Rewrite (.docx / notes)',
      prompt: 'Rewrite 3 vague security sentences into full N6 layered prevention statements (or upload a styled Word memo).',
      checklist: [
        { id: 'c1', label: 'Replaced generic slogans with named technical controls' },
        { id: 'c2', label: 'Matched each prevention control to a concrete risk' },
        { id: 'c3', label: 'Included backup verification + least privilege' },
      ],
    },
  },
  {
    id: 'n6-integration-handover',
    section: 'Integration',
    group: 'capstone',
    wave: 'wave2',
    title: 'Word + Excel Management Handover Reconciliation',
    summary: 'Cross-app N6 handover checking accessibility, Word styles, Mail Merge outputs, and exact agreement with Excel financial summaries.',
    readinessTag: 'INTEGRATION_CONTROL · N6 Capstone',
    examTrap: 'Updating an Excel input rate without regenerating the Word handover briefing or merged letters leaves conflicting numbers in the submission packet.',
    contrasts: [
      {
        title: 'Accessibility & Document Structure',
        wrong: 'Formatting Word section headers manually with 16pt bold and blank Enter lines',
        right: 'Apply Heading 1/2 styles, add descriptive Alt Text to charts/tables, use explicit Page Breaks and header PAGE fields',
      },
      {
        title: 'Handover Figure Lock',
        wrong: 'Leaving stale draft totals in Word after correcting =PMT() or =IF() in Excel',
        right: 'Re-verify every key metric across Excel, Word, and Mail Merge preview, then inspect both files via ComputeLab MS Office Inspector',
      },
    ],
    workedExample: {
      scenario: 'After final Excel adjustment, total arrears changed from R14,200 to R15,850, and two learners now qualify for Distinction letters.',
      steps: [
        '1. Re-run Excel workbook calculations and inspect Print Preview (Landscape / Fit to 1 Page Wide).',
        '2. Update Word handover report figures to R15,850 and confirm Heading styles + Page fields.',
        '3. Refresh Mail Merge recipient filter so merged letters match updated Excel status.',
      ],
    },
    quickCheck: [
      {
        id: 'n6int-q1',
        prompt: 'You updated a rate cell in Excel after writing your Word management report. What must you verify before locking both deliverables?',
        options: [
          'Recalculated Excel outputs match every figure and count quoted in the Word handover report and Mail Merge',
          'Delete the Word report header so totals stay hidden',
          'Use spacebars to align updated Rand amounts manually',
          'Convert the .xlsx file into a .txt file by renaming it',
        ],
        correctIndex: 0,
        leak: 'INTEGRATION_CONTROL',
        rationale: 'Handover reconciliation ensures zero divergence across Excel, Word, and merged letters.',
      },
      {
        id: 'n6int-q2',
        prompt: 'Which Word habit makes a management handover report both accessible and clean to inspect?',
        options: [
          'Built-in Heading styles, proper tables with header rows, Alt Text on visuals, and PAGE fields in footers',
          'Repeated spaces for table columns and 10 blank paragraphs for page breaks',
          'Floating screenshots containing uneditable text',
          'Manually typed page numbers in paragraph 3',
        ],
        correctIndex: 0,
        leak: 'WORD_LAYOUT',
        rationale: 'Word structural accessibility and layout discipline are directly graded.',
      },
      {
        id: 'n6int-q3',
        prompt: 'What is the purpose of uploading both final .xlsx and .docx files to ComputeLab MS Office Inspector?',
        options: [
          'Verify live formulas, $ locks, Heading styles, merge fields, and changed-fact response with SHA-256 archival',
          'Encrypt the files without saving any summary',
          'Bypass lecturer moderation holds automatically',
          'Replace Excel formulas with static images',
        ],
        correctIndex: 0,
        leak: 'VERIFICATION_DISCIPLINE',
        rationale: 'Server and client Office inspection confirms method and structural integrity before moderation.',
      },
    ],
    evidenceTask: {
      title: 'Practical Evidence: Paired Word + Excel Handover Check',
      prompt: 'Upload an updated .docx report or .xlsx workbook proving structural formatting, formulas, and consistent handover numbers.',
      checklist: [
        { id: 'c1', label: 'Word uses built-in Heading styles + clean breaks/tables' },
        { id: 'c2', label: 'Excel figures match Word handover summary 100%' },
        { id: 'c3', label: 'Inspected and archived file(s) with zero high-severity leaks' },
      ],
    },
  },
  {
    id: 'n6-mastery-exam',
    section: 'Mastery',
    group: 'capstone',
    wave: 'wave2',
    title: 'N6 200-Mark Theory + Practical Exam Readiness',
    summary: 'Synthesis across Modules 2–5: past-paper command interpretation (Nov 2022 / Nov 2023), timing budget, and verification discipline.',
    readinessTag: 'TIME_DISCIPLINE · N6 200-Mark Prep',
    examTrap: 'Spending 35 minutes polishing cosmetics in one file starves Module 4/5 theory and cross-checking time in the final 15 minutes.',
    contrasts: [
      {
        title: 'Theory Precision Under Clock',
        wrong: 'Dropping to one-word guesses in Section A when short on time',
        right: 'Use compact Reason + Scenario Link frames (~2 concise lines per point) matching exact mark allocation',
      },
      {
        title: 'Final 10-Minute Lock Routine',
        wrong: 'Closing files without reopening saved destination copies or checking Print Preview',
        right: 'Audit filenames, formula/data integrity, changed-fact consistency, print scaling, and header/footer details before time ends',
      },
    ],
    workedExample: {
      scenario: '200-mark N6 paper breakdown (Theory Section A: System Software & Security/Viruses + Information Systems; Section B: Word + Excel Financial/Lookup + Integration).',
      steps: [
        '1. Allocate ~35% time to Theory Section A with precise technical wording.',
        '2. Build Excel logic with $ anchors first, check Print Preview (Fit to 1 Page Wide), then complete Word/Merge.',
        '3. Reserve final 10 minutes exclusively to reopen destination files and verify every required printout/file.',
      ],
    },
    quickCheck: [
      {
        id: 'n6m-q1',
        prompt: 'In an N6 paper combining Section A (Modules 3, 4, 5 theory) and Section B (Word & Excel practicals), how should you pace the final 10 minutes?',
        options: [
          'Reopen saved destination files, verify Print Preview/formulas/headers, and confirm exact filenames',
          'Start redesigning page borders and fancy WordArt fonts',
          'Delete working folders to clear desktop clutter before saving',
          'Re-type Excel totals manually over formulas to prevent edits',
        ],
        correctIndex: 0,
        leak: 'TIME_DISCIPLINE',
        rationale: 'Reserving closing minutes for output and file verification protects marks across both sections.',
      },
      {
        id: 'n6m-q2',
        prompt: 'A past-paper instruction awards 4 marks for advising an office on preventing macro viruses and ransomware. What earns 4/4?',
        options: [
          'Naming 4 concrete layered controls (e.g. disable untrusted macros, updated anti-malware, least-privilege accounts, verified offline 3-2-1 backups)',
          'Writing "Install security and be careful" four times',
          'Listing computer hardware ports without security relevance',
          'Explaining how to format a hard drive during business hours',
        ],
        correctIndex: 0,
        leak: 'COMMUNICATION_THEORY',
        rationale: 'Distinct, technically named layered controls map directly to memo mark ticks.',
      },
      {
        id: 'n6m-q3',
        prompt: 'When an N6 exam asks you to ROUND a VAT total to 2 decimal places for billing accuracy, why is Currency formatting alone insufficient?',
        options: [
          'Formatting only alters display decimals while underlying unrounded fractions can shift downstream summed totals',
          'Currency formatting deletes negative numbers',
          'ROUND converts formulas into plain text',
          'Excel only prints 2 decimals if Gridlines are enabled',
        ],
        correctIndex: 0,
        leak: 'INSTRUCTION_CONTROL',
        rationale: 'Explicit ROUND(..., 2) changes the stored numeric value so downstream totals reconcile accurately.',
      },
    ],
    evidenceTask: {
      title: 'Practical Evidence: Complete N6 Readiness Rehearsal',
      prompt: 'Combine an Office deliverable (.xlsx/.docx) or reflection summary confirming readiness across Modules 2–5.',
      checklist: [
        { id: 'c1', label: 'Verified formula logic (Mod 2) & scenario reasoning (Mod 3)' },
        { id: 'c2', label: 'Checked CLI commands (Mod 4) & security wording (Mod 5)' },
        { id: 'c3', label: 'Confirmed final files & print scaling cleanly' },
      ],
    },
  },
]

function normalizeN6Module(mod) {
  return {
    ...mod,
    sectionCode: mod.sectionCode || mod.section,
    releaseScope: mod.releaseScope || mod.wave || 'wave1',
    category: mod.category || mod.group,
    leakCode: mod.leakCode || mod.quickCheck?.[0]?.leak || 'THEORY_RECALL',
    concept: mod.concept || {
      summary: mod.summary,
      keyPoints: [
        `Focus area: ${mod.readinessTag}.`,
        ...(mod.contrasts || []).map((c) => `${c.title}: ${c.right}`),
      ],
    },
    cbtTip: mod.cbtTip || mod.examTrap || '',
    triggerTable:
      mod.triggerTable ||
      (mod.contrasts || []).map((c) => ({
        contrast: c.title,
        rule: `${c.right} (Avoid: ${c.wrong})`,
      })),
    guidedPractice: mod.guidedPractice || {
      title: `${mod.section} Guided Worked Scenario`,
      scenario: mod.workedExample?.scenario || '',
      steps: mod.workedExample?.steps || [],
    },
  }
}

export const N6_MODULES = RAW_N6_MODULES.map(normalizeN6Module)
