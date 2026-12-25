import type { LectureChapter, SceneVisualKey } from "../types/cloudverse";

export interface HandcraftedLecture {
  whatWeLearn: string;
  whyItMatters: string;
  stepByStepHowItWorks: string[];
  chapters: Omit<LectureChapter, "durationSec">[];
}

export function estimateSpeechSeconds(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  // Natural calm beginner classroom pace ~130 words per minute
  return Math.max(40, Math.round((words / 130) * 60));
}

function makeCh(
  id: string,
  stepNumber: number,
  stepLabel: string,
  title: string,
  visualKey: SceneVisualKey,
  narration: string,
  annotation: string,
  highlight: string
): Omit<LectureChapter, "durationSec"> {
  return { id, stepNumber, stepLabel, title, visualKey, narration, annotation, highlight };
}

export const HANDCRAFTED_LECTURES: Record<string, HandcraftedLecture> = {
  "c2-what-is-cloud": {
    whatWeLearn:
      "You will learn what cloud computing truly means in plain English, where your online files physically live, how computers communicate with cloud data centers step by step, why modern companies rely on rented infrastructure, and how to practice uploading and securing a real simulated file in the Virtual Cloud Lab.",
    whyItMatters:
      "Almost every digital product you use today — Gmail, YouTube, UPI payments, Netflix, Instagram, and university portals — runs on cloud infrastructure. Understanding cloud computing removes the mystery behind modern software and opens beginner-friendly career paths for students from commerce, arts, science, and engineering backgrounds alike.",
    stepByStepHowItWorks: [
      "You create or select a file (like a PDF report or photo) on your personal laptop or phone.",
      "When you click upload, your device breaks the file into tiny numbered digital pieces called packets and encrypts them for safe travel.",
      "Your home Wi-Fi or mobile network sends those packets through internet routers and fiber-optic cables to a cloud provider's data center.",
      "A cloud server verifies who you are (authentication), stores duplicate backup copies across multiple hard drives, and confirms the upload succeeded.",
      "Later, when you sign in from a completely different device like your mobile phone, the cloud server fetches your file securely and sends it straight back to your screen.",
    ],
    chapters: [
      makeCh(
        "c2-ch1",
        1,
        "Friendly Introduction",
        "Welcome to Today's Cloud Class",
        "cloud-sync-devices",
        "Hey everyone! Welcome to today's CloudVerse AI class. I am Dr. Maya, and whether you are joining from a B.Com, B.Sc, B.A., business, or engineering background, I am so glad you are here. Before we start, I want you to pause and imagine something that has probably happened to you or a friend before. Imagine you spend three whole days typing an important college project report on your laptop. You finally finish it at midnight, save it safely on your desktop, and go to sleep feeling relieved. Now, what happens if your laptop suddenly refuses to turn on the very next morning, or someone accidentally spills water over the keyboard? Because that file lived only on your personal laptop's hard drive, you might suddenly lose access to all of your hard work right before your submission deadline. That real, everyday fear is one of the exact problems cloud computing was built to solve. Take a deep breath, relax, and get comfortable — by the end of this class, you will understand the cloud clearly from the ground up.",
        "Board Question: What happens if your laptop breaks tomorrow?",
        "Cloud solves single-device failure"
      ),
      makeCh(
        "c2-ch2",
        2,
        "What We Are Learning",
        "Our Roadmap for This Lesson",
        "cloud-sync-devices",
        "Let us look closely at what exactly we are going to learn today, so nothing feels confusing or rushed. First, we will answer the biggest beginner myth: is the cloud actually up in the sky? Spoiler alert, it is not! Second, we will build a clear mental picture of what cloud computing means by connecting it to things you already use every single day, like Google Drive and electricity grids. Third, we will walk step by step through what physically happens to a file from the moment you click upload on your laptop until it opens on your mobile phone across town. Fourth, we will translate common technical words such as server, data center, cloud storage, bandwidth, and redundancy into simple everyday English the moment they appear. Finally, we will head into the Virtual Cloud Lab together, look at the most common mistakes beginners make, recap the key ideas carefully, and check your understanding with friendly reflection questions.",
        "Class Agenda: Myth → Mental Model → Step-by-Step Flow → Lab",
        "Clear 12-step beginner roadmap"
      ),
      makeCh(
        "c2-ch3",
        3,
        "Why It Matters",
        "Why Businesses and Students Need Cloud",
        "elastic-scaling",
        "Before we memorize any definition, a smart learner always asks one question first: why does this even exist? Imagine you run a growing online bookstore. In a normal month, maybe two hundred shoppers visit your website each day. One small computer could handle that traffic easily. Suddenly, during a big festival sale, fifty thousand shoppers rush onto your website in the same ten minutes! If you bought only one physical computer and placed it in your office, your website would freeze, crash, and send customers straight to a competitor. On the other hand, if you spent huge amounts of money buying twenty expensive computers just for one festival week, nineteen of those computers would sit completely idle and waste money for the remaining eleven months of the year. Cloud computing solves both sides of that headache. It lets companies rent extra computing power only during busy hours and scale right back down when the crowd leaves, saving money while keeping websites fast and dependable for everyone.",
        "Without cloud: Either crash during spikes OR waste money on idle hardware",
        "Pay only for what you actually use"
      ),
      makeCh(
        "c2-ch4",
        4,
        "Absolute Zero Explanation",
        "What Is Cloud Computing Really?",
        "datacenter-global",
        "Now let us strip away every buzzword and explain cloud computing from absolute zero. Cloud computing means renting computing resources — such as servers, file storage, databases, and ready-made software — over the internet instead of buying, storing, and maintaining all of that physical equipment inside your own home or office. Read that again gently: the word 'cloud' is simply a friendly nickname for powerful computers sitting inside secure, air-conditioned buildings called data centers somewhere else in the world. Long ago, engineers drew a fluffy cloud shape on whiteboards whenever they wanted to say 'the internet connects us to remote servers over there.' The drawing stuck, and today we call those remote, on-demand computing services the cloud. Whenever you watch a video on YouTube, save photos to Google Photos, or send a document through email, your device is borrowing storage and processing power from a cloud provider over an internet connection. You do not see the metal cabinets, flashing lights, or cooling fans, yet real physical machines are working quietly behind the scenes to answer your request in milliseconds.",
        "Cloud = Renting real computers in remote data centers over the internet",
        "No magic sky — real physical servers"
      ),
      makeCh(
        "c2-ch5",
        5,
        "How It Works Step by Step",
        "Following a File From Laptop to Phone",
        "internet-journey",
        "Let us trace exactly what happens step by step when you upload an important document from your laptop to the cloud and later open it on your mobile phone. Step one: You select your file, say my-project-report dot pdf, and click upload. Your laptop does not shove the whole file down one giant pipe all at once. Instead, it slices the file into tiny numbered pieces called packets and scrambles them safely using encryption — like locking your letter inside an unbreakable envelope before mailing it. Step two: Those packets leave your home through your Wi-Fi router and sprint along underground and undersea fiber-optic cables that carry data using pulses of light. Step three: The packets arrive at a cloud provider's data center, where a specialized computer called a server checks your login identity to make sure you actually have permission to save files into that account. Step four: The server writes your file safely onto durable storage drives and quietly makes backup copies on separate drives so that even if one disk wears out, your report stays safe. Step five: The next morning, when you open Google Drive on your mobile phone from a café across town, your phone sends a secure request to that exact same cloud service, the server verifies you again, and your intact document appears on your screen in under a second.",
        "Flow: Laptop → Encrypt & Slice → Fiber Cables → Auth Check → Backup → Phone",
        "Encrypted packets + backup copies"
      ),
      makeCh(
        "c2-ch6",
        6,
        "Real-World Example",
        "Google Drive and the Electricity Grid",
        "cloud-sync-devices",
        "To lock this idea firmly in your memory, let us combine two simple real-world examples you already know. First, think about Google Drive. When you upload your resume PDF to Google Drive, that document does not sit secretly inside your laptop's battery or float near an airplane. It lives on Google's cloud infrastructure inside protected server racks. That is why you can close your laptop, travel to another city, sign into your account on a library computer, and immediately edit or print that exact resume. Now let us pair that with a second classic analogy: the electricity grid. When you want to charge your phone or turn on a ceiling fan, you do not build a private power station in your backyard, hire engineers to maintain generators, or shovel fuel every evening. You simply plug into the wall socket, use whatever electricity you need, and pay the utility company a monthly bill for the exact units you consumed. Cloud computing brings that same utility convenience to technology. Instead of building your own private server room, you plug into providers like Amazon Web Services, Microsoft Azure, or Google Cloud, use exactly the storage and computing power your project needs, and pay based on real usage.",
        "Analogy: Electricity Grid = Plug in, use what you need, pay per unit",
        "Utility billing model for computing"
      ),
      makeCh(
        "c2-ch7",
        7,
        "Visual Demonstration",
        "Reading the Cloud Sync Diagram",
        "cloud-sync-devices",
        "Look closely at the animated diagram right above your captions. On the left side, you see your personal laptop sending an upward stream of data packets toward the cloud symbol in the center. That glowing middle section represents both the internet pathway and the cloud provider's server cluster working together. Notice the arrow connecting downward from the cloud toward your mobile phone on the right. The key visual insight here is that your laptop and your phone never have to talk directly to each other or both stay switched on at the same time. The cloud sits reliably in the middle as a central, always-awake meeting point. Even if your laptop runs out of battery completely and sits inside your backpack, the cloud copy remains online twenty-four hours a day, ready to answer your mobile phone or a teammate's computer across the country whenever they sign in.",
        "Visual Insight: Central cloud hub decouples your laptop from your phone",
        "Always-awake central meeting point"
      ),
      makeCh(
        "c2-ch8",
        8,
        "Technical Terminology",
        "Plain-English Glossary of Cloud Terms",
        "datacenter-global",
        "Now let us pause and unpack every important technical term we just heard so you can use these words naturally in exams and interviews without ever feeling intimidated. First, a Server is simply a dedicated computer designed to stay powered on around the clock and deliver data or web pages whenever client devices ask for them. Second, a Data Center is the heavily guarded, climate-controlled physical building that houses thousands of servers arranged neatly inside metal racks, complete with backup batteries and diesel generators so power interruptions do not knock apps offline. Third, Cloud Storage refers to durable online disk space organized into logical folders often called buckets, where you save PDFs, images, videos, and backups. Fourth, Redundancy means keeping extra backup copies of your data in more than one place automatically so a single broken hard drive never causes data loss. And fifth, On-Demand Scalability means the ability to grow your computing resources larger when traffic surges and shrink them smaller again when traffic calms down, usually within seconds rather than waiting weeks to buy hardware.",
        "Terms: Server · Data Center · Storage Bucket · Redundancy · Scalability",
        "Speak technical words with confidence"
      ),
      makeCh(
        "c2-ch9",
        9,
        "Practical Demonstration",
        "Trying Cloud Storage in Virtual Lab",
        "storage-bucket",
        "Watching concepts clearly is step one, but real cloud confidence happens the moment you click the buttons yourself. Right after this lesson, I want you to open the Virtual Cloud Lab from the Quiz and Lab tab below and navigate to the Storage area. Inside that safe practice sandbox, you will create or open a simulated cloud storage bucket — remember, a bucket is just a tidy cloud container for your files. Notice the visibility setting: every bucket starts as Private or Public Read. Watch carefully what happens when you upload a sample file like index dot html or a study PDF into a Private bucket versus a Public Read bucket. In a Private bucket, only authorized account owners can open the file, which is ideal for personal ID proofs, financial sheets, and private backups. In a Public Read bucket, anyone with the link can view the page, which is how websites let visitors load images and HTML pages smoothly. Play with those settings without fear — because this is a simulated lab, you cannot accidentally expose real data or rack up a cloud bill!",
        "Hands-on Goal: Upload a file + compare Private vs Public Read buckets",
        "Practice safely inside Virtual Cloud Lab"
      ),
      makeCh(
        "c2-ch10",
        10,
        "Common Mistakes",
        "Four Mistakes Beginners Often Make",
        "security-shield",
        "Let me share four very common beginner misunderstandings I see students make every semester, so you can sidestep all of them right away. Mistake number one is assuming 'public cloud' means your personal files are visible to the public internet. It does not! Public cloud only means the underlying building and hardware are shared among many customers; your individual files stay locked strictly behind your account permissions until you explicitly choose to share them. Mistake number two is assuming the cloud means you no longer have any responsibility for security. In reality, cloud providers lock the building doors and maintain the servers, while you remain responsible for strong passwords, multi-factor authentication, and keeping private buckets closed. Mistake number three is thinking you must be a brilliant programmer before learning cloud computing. Cloud roles include support associates, cost analysts, project coordinators, and architects — curiosity and clear fundamentals matter far more at the start. And mistake number four is leaving practice servers running in real cloud accounts after a tutorial, which slowly drains budget if you forget to stop them.",
        "Warning: Public cloud infrastructure ≠ public file visibility",
        "Shared responsibility keeps data safe"
      ),
      makeCh(
        "c2-ch11",
        11,
        "Detailed Recap",
        "Pulling Every Big Idea Together",
        "cloud-benefits",
        "You made it through our complete core class on cloud computing — let us pause and recap everything cleanly so it sticks firmly in your long-term memory. First, cloud computing lets you rent servers, storage, databases, and software over the internet rather than buying and repairing physical hardware yourself. Second, the cloud lives inside real, physical, highly secured data centers around the world, protected by cooling systems, backup power, and automatic redundant copies of your files. Third, when you upload a file from a laptop and read it from a phone, encrypted packets travel over fiber-optic cables to a cloud server that acts as a reliable, always-awake central meeting point. Fourth, companies choose the cloud because it replaces huge upfront purchases with flexible utility-style billing and instant scalability during busy periods. And fifth, keeping private data locked in Private buckets while sharing only what belongs on the web is your very first real-world cloud security habit.",
        "Recap: Real Data Centers + Encrypted Transit + Utility Billing + Security",
        "All core foundations connected"
      ),
      makeCh(
        "c2-ch12",
        12,
        "Questions & Reflection",
        "Test Your Thinking Before Moving On",
        "interview-chat",
        "Before we close today's lecture and unlock your next module, I want to leave you with three friendly questions to think about — just like we would at the end of a real university class. Question one: If a small local bakery decides to launch an online cake ordering app, why would renting cloud storage and servers be smarter than buying a loud computer to sit under the cash register? Question two: Where are your Google Drive photos physically sitting when you turn your phone completely off for the night? And question three: Suppose you open a new cloud storage bucket to store family passport scans — should you leave that bucket on Private or switch it to Public Read, and why? Write your thoughts inside the Short Reflection box in the Quiz and Lab tab, try the knowledge check quiz, and ask Bubblu TA right beside this player if you want another everyday analogy or want to double-check your reasoning. Great work today — I will see you in the next class!",
        "Next Step: Answer the Quiz + Complete the Storage Bucket Lab",
        "Turn understanding into hands-on skill"
      ),
    ],
  },

  "c1-computer": {
    whatWeLearn:
      "You will learn how every computer — from your smartphone to an enterprise cloud server — processes information using three essential hardware teammates: CPU, RAM, and Storage, why a computer cannot run fast using storage alone, and how this exact knowledge lets you size real cloud servers wisely later.",
    whyItMatters:
      "Every time you launch a virtual machine inside AWS, Azure, or Google Cloud, the very first screen asks you to choose how many CPUs, how many gigabytes of RAM, and how much disk storage you want. Understanding what each part actually does prevents slow websites and protects companies from wasting thousands of dollars on oversized machines.",
    stepByStepHowItWorks: [
      "An input device (keyboard, mouse, touchscreen, or incoming web request) delivers a task to the computer.",
      "The operating system copies the needed program and active data from slow long-term Storage into super-fast working memory called RAM.",
      "The CPU (Central Processing Unit) fetches those active instructions directly from RAM, performs calculations or decisions rapidly, and produces a result.",
      "If the user chooses to save their work permanently, the computer writes the final result safely back out onto long-term Storage (SSD or hard drive).",
    ],
    chapters: [
      makeCh(
        "c1c-ch1",
        1,
        "Friendly Introduction",
        "Welcome to Day One of CloudVerse",
        "computer-basics",
        "Hello and welcome to Day One of CloudVerse AI! I am Dr. Maya, and I want to reassure you right from the start: you do not need any background in computer science, coding, or mathematics to succeed here. When students hear words like CPU, RAM, gigabytes, and SSD inside cloud tutorials, many politely nod along even though nobody ever slowed down to explain what those parts actually do inside a machine. Today we are going to change that completely. We will treat a computer like a familiar, understandable workspace you already use every day, so that when we talk about giant cloud servers in upcoming lessons, everything will click instantly and naturally.",
        "Zero-jargon start: Everyone can master computer fundamentals",
        "No prior IT background needed"
      ),
      makeCh(
        "c1c-ch2",
        2,
        "What We Are Learning",
        "Meeting the Three Core Teammates",
        "computer-basics",
        "In this lesson, we are focusing carefully on the relationship between four simple stages inside every computing device: Input, Processing, Working Memory, and Long-Term Storage. More specifically, we will learn what a CPU does, why a computer desperately needs RAM instead of reading everything straight from disk storage, why files disappear from RAM when power turns off while Storage remembers them forever, and how cloud providers like AWS let you customize these exact three numbers whenever you spin up a server.",
        "Core Trio: CPU (Brain) · RAM (Desk) · Storage (Bookshelf)",
        "Same 3 parts inside phones and servers"
      ),
      makeCh(
        "c1c-ch3",
        3,
        "Why It Matters",
        "Why Cloud Engineers Must Know Hardware",
        "vm-specs",
        "You might wonder why a cloud computing student needs to care about physical computer parts when everything runs online. The answer is simple: cloud pricing is directly tied to CPU, RAM, and Storage! If you pick a server with too little RAM for an online store, customers experience frozen checkouts and crashes. On the other hand, if you pick a huge server with 64 gigabytes of RAM when your tiny student blog only needs 1 gigabyte, you pay a huge bill every month for memory sitting completely empty. Knowing what each component contributes helps you make smart, confident, cost-aware decisions.",
        "Cloud Reality: Right-sizing CPU & RAM saves real money",
        "Avoid crashes and wasted cloud bills"
      ),
      makeCh(
        "c1c-ch4",
        4,
        "Absolute Zero Explanation",
        "The Study Desk Analogy Explained",
        "computer-basics",
        "Let us picture a student preparing for final exams inside a quiet bedroom. Look around that room and spot three things. First, there is your own brain: it reads questions, solves math problems, and makes decisions. Inside a computer, that thinking brain is called the CPU, short for Central Processing Unit. Second, there is your flat wooden study desk: you spread open the exact two notebooks and calculator you are actively using right this minute so your hands can reach them immediately. Inside a computer, that active desk is called RAM, short for Random Access Memory. Third, there is the tall bookshelf standing against the wall: it holds all forty of your textbooks safely all year long, even while you sleep with the lights off. Inside a computer, that permanent bookshelf is called Storage — usually a fast Solid-State Drive, or SSD. Notice how clean and honest that relationship is: the brain thinks, the desk holds active work, and the bookshelf saves everything permanently.",
        "CPU = Brain · RAM = Open Study Desk · Storage = Permanent Bookshelf",
        "Active desk vs permanent bookshelf"
      ),
      makeCh(
        "c1c-ch5",
        5,
        "How It Works Step by Step",
        "Why a Server Cannot Skip RAM",
        "vm-specs",
        "This brings us to one of the best beginner questions in all of computing: if Storage already remembers everything safely, why does a computer or server need RAM at all? The honest answer comes down to dramatic speed differences! Imagine having to walk across campus to the library basement every single time you wanted to read one sentence of a textbook, and then walking back to solve one math step. You would get almost nothing done. Reading directly from long-term Storage is thousands of times slower than grabbing data sitting right next to the CPU inside RAM. So whenever you open an app or a cloud server receives requests from hundreds of shoppers, the operating system copies the working data into RAM right beside the CPU. Because RAM is built purely from high-speed electronic chips with zero waiting, the CPU can read and update millions of details per second, keeping your apps snappy and responsive. The only trade-off is that RAM is temporary memory: the instant power switches off, RAM clears itself clean — just like clearing off your study desk before going to bed — which is why anything important must be saved back to permanent Storage.",
        "Speed gap: RAM sits beside CPU for ultra-fast active reads & writes",
        "Why RAM is essential for fast apps"
      ),
      makeCh(
        "c1c-ch6",
        6,
        "Real-World Example",
        "Opening Twenty Browser Tabs at Once",
        "computer-basics",
        "You have almost certainly felt RAM running low in real life even if nobody named it for you! Suppose you open your laptop to study and launch a video call, Spotify music, a PDF viewer, and twenty-five open browser tabs at the exact same moment. Each open tab reserves a little patch of space on your study desk, which is RAM. As soon as the desk runs completely out of free surface area, your computer starts scrambling frantically to swap papers back and forth between the desk and the slow bookshelf on disk. Suddenly your mouse lags, videos stutter, and tabs take ages to switch! Upgrading RAM simply gives the computer a wider desk so many programs and web visitors can run side by side smoothly without bumping into one another.",
        "Real Life: Too many open tabs = study desk (RAM) completely full",
        "More RAM = smoother multitasking"
      ),
      makeCh(
        "c1c-ch7",
        7,
        "Visual Demonstration",
        "Tracing Data Inside the Diagram",
        "computer-basics",
        "Follow the flow moving across our classroom board right now. On the left edge, an instruction enters from the user — perhaps clicking a button to open a spreadsheet. Immediately the pathway passes through the CPU core to coordinate the action, while the RAM block glows right next to it holding the active spreadsheet cells in ultra-fast electronic memory. When the user clicks Save, look how the glowing packet drops downward safely into the Storage block on the right so that shutting down the machine tonight will never erase their calculations. Keeping that left-to-right picture in mind makes every server spec sheet you ever read immediately understandable.",
        "Trace: Input → CPU + RAM active loop → Save to Storage",
        "Visualize volatile vs persistent memory"
      ),
      makeCh(
        "c1c-ch8",
        8,
        "Technical Terminology",
        "Understanding Specs: vCPU, GB, and SSD",
        "vm-specs",
        "Let us decode the exact labels you will see inside every cloud console tomorrow. First, vCPU stands for virtual Central Processing Unit — it tells you how many processing lanes are assigned to your cloud machine to handle math and requests simultaneously. Second, GB of RAM measures how big your active working desk is in gigabytes; a tiny practice website might run comfortably on 1 GB of RAM, while a busy database server may need 16 GB or 64 GB. Third, SSD stands for Solid-State Drive, a modern fast storage device with no moving spinning parts, much faster and tougher than old magnetic Hard Disk Drives. Fourth, Volatile Memory is the formal textbook word for memory like RAM that wipes clean when power disappears, while Persistent Storage means storage that remembers your data reliably across reboots.",
        "Vocabulary: vCPU · GB RAM · SSD · Volatile vs Persistent",
        "Read cloud server menus effortlessly"
      ),
      makeCh(
        "c1c-ch9",
        9,
        "Practical Demonstration",
        "Comparing Server Sizes in Virtual Lab",
        "vm-specs",
        "After finishing this video, head straight into the Virtual Cloud Lab and click the Servers tab. You will notice three realistic starter server sizes waiting for you: Small with 1 CPU and 1 GB of RAM, Medium with 2 CPUs and 4 GB of RAM, and Large with 4 CPUs and 8 GB of RAM. Launch a Small Ubuntu Linux learning server first, then watch its resource card closely. Ask yourself: if this server only hosts a simple welcome page for my class portfolio, is Small plenty? Yes! And if I suddenly host a database serving thousands of live student quizzes simultaneously, upgrading to Medium or Large prevents the RAM desk from overflowing. Practicing that sizing habit builds real engineering judgment from day one.",
        "Lab Activity: Compare 1 CPU/1 GB vs 2 CPU/4 GB vs 4 CPU/8 GB",
        "Hands-on server right-sizing"
      ),
      makeCh(
        "c1c-ch10",
        10,
        "Common Mistakes",
        "Confusing RAM With File Storage",
        "computer-basics",
        "Let me highlight the single biggest mix-up beginners make: confusing RAM size with Storage size! A student might say, 'My phone says 8 gigabytes of RAM, so can I store 8 gigabytes of photos inside RAM?' No — photos, apps, and documents always live on your Storage drive, such as 128 GB or 256 GB of SSD storage. RAM only holds the tiny slice currently running while the screen is awake. Another common mistake is blaming the internet connection when a server actually ran out of RAM, causing it to pause or restart apps automatically with an Out of Memory error. Remembering desk versus bookshelf instantly separates storage issues, memory issues, and network issues.",
        "Avoid: Never confuse temporary RAM with permanent Storage space",
        "Desk ≠ Bookshelf"
      ),
      makeCh(
        "c1c-ch11",
        11,
        "Detailed Recap",
        "Summary of Computer Foundations",
        "computer-basics",
        "Let us bring all the pieces together cleanly. Every computer and every cloud server uses the exact same core teamwork: the CPU acts as the fast thinking brain executing instructions, RAM acts as the wide ultra-fast temporary study desk holding active tasks and keeping responses snappy, and Storage acts as the permanent bookshelf remembering your files safely even when power shuts completely off. You learned why a server cannot skip RAM — because reading directly from storage would drag apps down thousands of times slower — and you now recognize real cloud labels like vCPU, GB of RAM, SSD, volatile memory, and persistent storage.",
        "Key Trio locked in: Brain (CPU) + Desk (RAM) + Bookshelf (Storage)",
        "Ready for cloud server sizing"
      ),
      makeCh(
        "c1c-ch12",
        12,
        "Questions & Reflection",
        "Check Your Understanding Before Next Class",
        "interview-chat",
        "Before jumping to our next lesson on how the internet connects computers across the globe, pause and test yourself on three simple questions. First: if your friend complains that their laptop slows down badly whenever they open twenty browser tabs alongside a video call, which component is probably running full? Second: why must a server still keep permanent Storage even if it already has 32 gigabytes of super-fast RAM? And third: in your own words, explain why cloud companies charge more for a server with 8 GB of RAM than one with 1 GB of RAM. Take a moment to record your thought in the reflection box, complete the short quiz, and feel free to ask Bubblu TA right beside you to quiz you with another scenario!",
        "Next: Take the quiz + inspect server specs in Virtual Cloud Lab",
        "Explain concepts in your own words"
      ),
    ],
  },

  "c1-server": {
    whatWeLearn:
      "You will learn what makes a server different from an ordinary laptop, how servers stay online 24 hours a day to handle thousands of visitors simultaneously, how numbered software doors called ports keep traffic organized, and how to launch, stop, and observe a simulated server inside your Virtual Cloud Lab.",
    whyItMatters:
      "Every website, mobile banking app, streaming platform, and cloud API runs on a server. Once you understand servers clearly, advanced cloud topics like virtual machines, EC2, containers, load balancers, and firewalls suddenly make complete common sense.",
    stepByStepHowItWorks: [
      "A visitor opens a browser or mobile app and sends a request over the internet toward the server's digital address (IP address).",
      "The server's firewall checks which numbered port the request is knocking on — such as port 443 for secure HTTPS web pages.",
      "Web server software running inside the server reads the request, fetches the matching page or database record, and builds a response.",
      "The server sends that response right back over the internet to the visitor's screen, often in less than one hundred milliseconds.",
    ],
    chapters: [
      makeCh(
        "c1s-ch1",
        1,
        "Friendly Introduction",
        "Demystifying the Word 'Server'",
        "server-waiter",
        "Welcome back to class, everyone! When people hear the word 'server' for the first time, they often picture intimidating flashing green screens inside a secret sci-fi movie bunker. Let me take all of that mystery away in the next few minutes. A server is actually one of the friendliest, most practical ideas in all of technology. At its heart, a server is simply a reliable computer with a job — and its job is to serve helpful information to other computers politely, quickly, and around the clock. Let us explore how it works step by step together!",
        "No sci-fi mystery: A server is simply a computer with a job",
        "Servers serve requests 24/7"
      ),
      makeCh(
        "c1s-ch2",
        2,
        "What We Are Learning",
        "Inside a Working Server",
        "server-waiter",
        "Today we are going to answer five practical questions cleanly. First: how is a server similar to and different from your personal laptop? Second: why does the word 'client' always show up alongside 'server'? Third: how can a single server answer hundreds of people at the exact same moment? Fourth: what are numbered ports like 80, 443, and 22, and why should beginners care about them? And fifth: how do you safely start, inspect, and stop a virtual server right inside our Virtual Cloud Lab?",
        "5 Questions: Laptop vs Server · Client · Concurrency · Ports · Lab",
        "Complete beginner guide to servers"
      ),
      makeCh(
        "c1s-ch3",
        3,
        "Why It Matters",
        "Why Websites Cannot Live on Your Laptop",
        "server-waiter",
        "Think about what would happen if you saved a college club website on your personal laptop at home and emailed the link to fifty classmates. The moment you closed your laptop lid to eat dinner, took your laptop to class on unreliable Wi-Fi, or restarted Windows for an update, your website would vanish completely for every visitor! Real websites and apps need dependable machines connected to ultra-fast internet lines, industrial cooling, backup batteries, and zero accidental lid-closing. That is precisely why dedicated servers exist.",
        "Laptops sleep and move; servers stay awake with stable power & fiber",
        "Always-on reliability for users"
      ),
      makeCh(
        "c1s-ch4",
        4,
        "Absolute Zero Explanation",
        "Client and Server Explained Simply",
        "server-waiter",
        "Whenever two devices talk over the internet, they take one of two clear roles: the Client or the Server. The Client is the device asking for something — for example, your smartphone requesting a YouTube video, or your laptop browser opening a news article. The Server is the computer receiving that request, preparing the answer, and sending it back. Notice that hardware-wise, a server still contains the exact same three teammates we met in Lesson 1: a CPU brain, fast RAM working memory, and permanent Storage! It simply trades away colorful desktop wallpapers and speakers in exchange for stronger reliability, faster networking, and lean command-line software tuned to serve users non-stop.",
        "Roles: Client asks (phone/laptop) → Server prepares & answers",
        "Same CPU, RAM & Storage inside"
      ),
      makeCh(
        "c1s-ch5",
        5,
        "How It Works Step by Step",
        "Waiters, Kitchens, and Numbered Ports",
        "firewall-guard",
        "Let us walk step by step through what happens when a customer visits a website hosted on a server. Picture a busy cafe. Customers (Clients) sit down at tables and send orders back toward the kitchen (Server). When your request arrives at a server's digital street address (its IP address), how does the server know whether you are asking for a web page, sending an email, or trying to log in as the administrator? It checks the Port number! Think of a port as a clearly labeled service window on the side of the kitchen. Window 80 is labeled HTTP for regular web pages. Window 443 is labeled HTTPS for encrypted, lock-icon secure web pages — the window almost every modern site uses. Window 22 is labeled SSH, a staff-only back door used by administrators to manage Linux servers securely. The firewall acts like the friendly security guard standing in front of those windows, checking who is allowed through which door.",
        "Service Windows: Port 80 (HTTP) · Port 443 (HTTPS) · Port 22 (SSH)",
        "Ports keep server traffic organized"
      ),
      makeCh(
        "c1s-ch6",
        6,
        "Real-World Example",
        "How an Online Exam Portal Handles Thousands",
        "elastic-scaling",
        "Picture a university publishing semester exam results at 10:00 AM sharp. For the entire previous night, only two students refreshed the page each minute, so a single quiet server sat nearly asleep. At exactly 10:00 AM, twelve thousand anxious students click 'Check Result' in the same thirty seconds! Each click becomes a separate client request entering the server on port 443. If that server has fast CPUs and generous RAM — or better yet, sits behind a smart traffic coordinator called a Load Balancer that spreads students across several identical cloud servers — every student smoothly views their marks instead of staring at a spinning white error screen.",
        "Scale Example: Load balancers share traffic across multiple servers",
        "Smooth peak-hour performance"
      ),
      makeCh(
        "c1s-ch7",
        7,
        "Visual Demonstration",
        "Watching the Request-Response Loop",
        "server-waiter",
        "Keep your eyes on the animated classroom board above. Notice how a request arrow leaves the visitor device on the left, pauses briefly while traveling across the internet line, lights up the server block in the center while processing your query, and then sends a bright response arrow carrying your webpage right back to the left. That clean back-and-forth rhythm is called the Request-Response Cycle, and it is the heartbeat of the entire internet. Every time you tap Like on a post, check a train schedule, or ask Bubblu a question inside CloudVerse AI, that exact cycle completes quietly in a fraction of a second.",
        "Core Rhythm: Request goes in → Server processes → Response returns",
        "Heartbeat of every web app"
      ),
      makeCh(
        "c1s-ch8",
        8,
        "Technical Terminology",
        "Key Server Words Made Crystal Clear",
        "os-bridge",
        "Let us quickly define four words you will hear constantly whenever cloud engineers chat about servers. First, Uptime measures the percentage of time a server stays awake and reachable — professional cloud services aim for 99.9 percent uptime or higher, meaning only minutes of downtime across an entire year. Second, Headless means a server runs without a monitor, mouse, or graphical desktop attached; engineers control it remotely through clean typed commands. Third, Linux is the free, lightweight, rock-solid operating system that runs on the vast majority of cloud servers worldwide. Fourth, IP Address is the unique numerical address identifying your server on a network so incoming client requests know exactly where to knock.",
        "Terms: Uptime · Headless · Linux · IP Address",
        "Practical everyday server vocabulary"
      ),
      makeCh(
        "c1s-ch9",
        9,
        "Practical Demonstration",
        "Launching Your First Server in the Lab",
        "vm-specs",
        "Now let us turn theory into muscle memory! Open Virtual Cloud Lab from the Quiz and Lab tab below and explore the Servers screen. You will see a starter Ubuntu Linux server already running with its private IP address (`10.0.1.14`) and CPU/RAM spec badge. Try clicking Create Server to spin up your own second virtual server: give it a clear purpose-driven name like web-demo-01, select Ubuntu Linux as the operating system, pick Small (1 CPU, 1 GB RAM), and attach it to the starter-vpc network. Watch it appear in the list, toggle Stop and Start to see how lifecycle states transition cleanly, and then check the Network tab to confirm ports 80 and 443 are open while port 22 stays safely guarded.",
        "Lab Walkthrough: Create VM → Toggle Power → Inspect Network Ports",
        "Your first real simulated server"
      ),
      makeCh(
        "c1s-ch10",
        10,
        "Common Mistakes",
        "Mistakes That Catch New Learners",
        "firewall-guard",
        "Here are three super common mistakes beginners make with servers so you can dodge them early. First, leaving port 22 (SSH) wide open to the entire planet without strong keys or IP restrictions — always keep admin doors tightly guarded! Second, confusing 'stopped' with 'deleted': in real cloud accounts, stopping a virtual machine pauses compute charges, yet attached storage disks can still cost a small monthly fee until you delete unused practice projects. Third, naming servers vague titles like 'test1' or 'myvm' — picking clear names like 'portfolio-web-prod' helps teammates understand every resource instantly during troubleshooting.",
        "Good Habits: Guard SSH · Clean up unused disks · Use clear names",
        "Think like a thoughtful engineer"
      ),
      makeCh(
        "c1s-ch11",
        11,
        "Detailed Recap",
        "Everything You Now Know About Servers",
        "server-waiter",
        "Take a moment to appreciate how much clearer the word 'server' feels now compared to ten minutes ago. A server is not magic hardware; it is a dependable, always-on computer containing CPU, RAM, and Storage dedicated to answering Client requests over the internet. Traffic flows cleanly through numbered service windows called Ports — port 80 for HTTP, port 443 for encrypted HTTPS, and port 22 for admin SSH — protected by firewall rules. You also learned why cloud teams rely on Linux, uptime targets, headless management, and clear server naming.",
        "Summary: Client ↔ Port/Firewall ↔ Always-On Linux Server",
        "Solid foundation for AWS EC2 & Azure VMs"
      ),
      makeCh(
        "c1s-ch12",
        12,
        "Questions & Reflection",
        "Think Like a Cloud Support Engineer",
        "interview-chat",
        "Here is a real beginner interview scenario to test your understanding before closing class: Suppose a local restaurant launches a brand-new menu website, and one afternoon a customer calls saying the page will not load at all after someone tweaked the firewall settings. Which two numbered ports would you check first to make sure regular visitors can enter? Write down your explanation in the Short Reflection box, pass the quiz check, and then launch your own simulated server in the Virtual Cloud Lab. If you want to practice explaining your answer out loud, tap Ask Bubblu TA right beside this player!",
        "Scenario: Which ports serve web traffic after a firewall change?",
        "Real support-interview readiness"
      ),
    ],
  },
};
