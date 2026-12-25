import { useEffect, useRef } from "react";
import type { SceneVisualKey } from "../../types/cloudverse";

interface SceneCanvasProps {
  visualKey: SceneVisualKey;
  sceneIndex: number; // 0..3
  isPlaying: boolean;
}

/**
 * Pure animated SVG visual scenes for CloudVerse AI's video-style learning player.
 * Every scene responds dynamically to sceneIndex (0–3) and isPlaying state,
 * pausing SMIL animations in exact place whenever playback pauses or buffers.
 */
export function SceneCanvas({ visualKey, sceneIndex, isPlaying }: SceneCanvasProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dashClass = isPlaying ? "animate-flow-dash" : "";

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    try {
      if (isPlaying) {
        if (typeof svg.unpauseAnimations === "function") svg.unpauseAnimations();
      } else {
        if (typeof svg.pauseAnimations === "function") svg.pauseAnimations();
      }
    } catch {
      // ignore in environments without SVG SMIL timeline support
    }
  }, [isPlaying, sceneIndex, visualKey]);

  // Special hero storyboard requested explicitly for "What is cloud computing?"
  if (visualKey === "cloud-sync-devices") {
    return (
      <svg ref={svgRef} viewBox="0 0 760 280" className="w-full h-full" aria-label="Animated cloud file sync storyboard">
        <defs>
          <linearGradient id="cvCloudGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#A78BFA" />
            <stop offset="100%" stopColor="#38BDF8" />
          </linearGradient>
          <filter id="cvGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Background subtle grid */}
        <g opacity="0.14" stroke="#64748B" strokeWidth="0.6">
          {[60, 120, 180, 240].map((y) => (
            <line key={y} x1="0" y1={y} x2="760" y2={y} />
          ))}
          {[120, 240, 360, 480, 600].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="280" />
          ))}
        </g>

        {/* Connecting Fiber Lines */}
        <path
          d="M175 155 C235 155, 250 118, 312 118"
          fill="none"
          stroke={sceneIndex >= 1 ? "#38BDF8" : "#253058"}
          strokeWidth="3.5"
          strokeDasharray="8 8"
          className={sceneIndex >= 1 ? dashClass : ""}
        />
        <path
          d="M448 118 C515 118, 525 155, 585 155"
          fill="none"
          stroke={sceneIndex >= 3 ? "#A78BFA" : "#253058"}
          strokeWidth="3.5"
          strokeDasharray="8 8"
          className={sceneIndex >= 3 ? dashClass : ""}
        />

        {/* Scene 1: Student Laptop */}
        <g opacity={sceneIndex === 0 ? 1 : 0.72} className="transition-opacity duration-300">
          <rect
            x="55"
            y="108"
            width="120"
            height="80"
            rx="10"
            fill="#141B34"
            stroke={sceneIndex === 0 ? "#A78BFA" : "#2E3A66"}
            strokeWidth={sceneIndex === 0 ? "2.5" : "1.5"}
          />
          <rect x="42" y="188" width="146" height="12" rx="6" fill="#242E52" />
          {/* File card inside laptop */}
          <rect x="92" y="126" width="46" height="44" rx="6" fill="#1E294D" stroke="#7DD3FC" strokeWidth="1.5" />
          <line x1="100" y1="140" x2="130" y2="140" stroke="#7DD3FC" strokeWidth="2" />
          <line x1="100" y1="150" x2="124" y2="150" stroke="#A78BFA" strokeWidth="2" />
          <line x1="100" y1="160" x2="128" y2="160" stroke="#94A3B8" strokeWidth="2" />
          <text x="115" y="228" textAnchor="middle" fill="#F1F5F9" fontSize="13" fontWeight="600">
            Student Laptop
          </text>
          <text x="115" y="246" textAnchor="middle" fill="#94A3B8" fontSize="11">
            {sceneIndex === 0 ? "Saving notes.pdf..." : "Saved & sent"}
          </text>
        </g>

        {/* Animated Moving File Packet (Scene 2: Laptop -> Cloud) */}
        {sceneIndex === 1 && (
          <g filter="url(#cvGlow)">
            <rect x="0" y="0" width="28" height="22" rx="5" fill="#38BDF8">
              <animateMotion
                dur="1.8s"
                repeatCount="indefinite"
                path="M162 146 C225 146, 240 108, 302 108"
              />
            </rect>
            <text x="242" y="88" textAnchor="middle" fill="#7DD3FC" fontSize="12" fontWeight="600">
              Uploading via HTTPS...
            </text>
          </g>
        )}

        {/* Scene 2 & 3: Cloud Server Hub */}
        <g opacity={sceneIndex >= 1 ? 1 : 0.45} className="transition-opacity duration-300">
          <path
            d="M315 152h130a26 26 0 0 0 4-51.5A38 38 0 0 0 342 86a24 24 0 0 0-27 66Z"
            fill="#141C3A"
            stroke={sceneIndex === 2 || sceneIndex === 1 ? "url(#cvCloudGrad)" : "#2E3A66"}
            strokeWidth={sceneIndex === 2 ? "3" : "2"}
          />
          {/* Mini server rack inside cloud */}
          <rect x="352" y="102" width="56" height="14" rx="3" fill="#0B0F1F" stroke="#7DD3FC" strokeWidth="1" />
          <rect x="352" y="120" width="56" height="14" rx="3" fill="#0B0F1F" stroke="#A78BFA" strokeWidth="1" />
          <circle cx="362" cy="109" r="2.2" fill={sceneIndex >= 2 ? "#34D399" : "#475569"} />
          <circle cx="362" cy="127" r="2.2" fill={sceneIndex >= 2 ? "#38BDF8" : "#475569"} />
          {sceneIndex === 2 && (
            <circle cx="380" cy="116" r="56" fill="none" stroke="#A78BFA" strokeOpacity="0.45" strokeWidth="2">
              <animate attributeName="r" values="46;68;46" dur="2s" repeatCount="indefinite" />
              <animate attributeName="opacity" values="0.6;0.05;0.6" dur="2s" repeatCount="indefinite" />
            </circle>
          )}
          <text x="380" y="182" textAnchor="middle" fill="#F1F5F9" fontSize="14" fontWeight="600">
            Cloud Server
          </text>
          <text x="380" y="200" textAnchor="middle" fill="#7DD3FC" fontSize="11.5">
            {sceneIndex === 2 ? "Stored safely + Backed up!" : "Global Data Center"}
          </text>
        </g>

        {/* Animated Moving File Packet (Scene 4: Cloud -> Mobile Phone) */}
        {sceneIndex === 3 && (
          <g filter="url(#cvGlow)">
            <rect x="0" y="0" width="24" height="18" rx="4" fill="#A78BFA">
              <animateMotion
                dur="1.7s"
                repeatCount="indefinite"
                path="M438 110 C505 110, 515 148, 590 148"
              />
            </rect>
          </g>
        )}

        {/* Scene 4: Mobile Phone */}
        <g opacity={sceneIndex === 3 ? 1 : 0.45} className="transition-opacity duration-300">
          <rect
            x="592"
            y="92"
            width="76"
            height="122"
            rx="14"
            fill="#141B34"
            stroke={sceneIndex === 3 ? "#22D3EE" : "#2E3A66"}
            strokeWidth={sceneIndex === 3 ? "2.5" : "1.5"}
          />
          <rect x="606" y="114" width="48" height="66" rx="6" fill="#1E294D" stroke="#A78BFA" strokeWidth="1.2" />
          <line x1="614" y1="130" x2="646" y2="130" stroke="#7DD3FC" strokeWidth="2" />
          <line x1="614" y1="142" x2="640" y2="142" stroke="#A78BFA" strokeWidth="2" />
          <line x1="614" y1="154" x2="644" y2="154" stroke="#34D399" strokeWidth="2" />
          <text x="630" y="236" textAnchor="middle" fill="#F1F5F9" fontSize="13" fontWeight="600">
            Mobile Phone
          </text>
          <text x="630" y="254" textAnchor="middle" fill="#34D399" fontSize="11">
            {sceneIndex === 3 ? "Same file opened anywhere!" : "Ready to sync"}
          </text>
        </g>

        {/* Scene step label */}
        <text x="380" y="34" textAnchor="middle" fill="#C4B5FD" fontSize="12.5" fontWeight="600">
          {["Step 1: Create & Save Locally", "Step 2: Encrypted Upload via Internet", "Step 3: Stored in Cloud Data Center", "Step 4: Open Instantly on Any Device"][sceneIndex]}
        </text>
      </svg>
    );
  }

  // Dynamic 4-node animated concept stage for all other 40+ lessons
  const stageConfigs: Record<
    string,
    { header: string; nodes: [string, string, string, string]; sub: [string, string, string, string]; accent: string }
  > = {
    "computer-basics": { header: "Inside Every Computer", nodes: ["Input", "CPU Brain", "RAM Desk", "Storage"], sub: ["Click / Type", "Processes math", "Fast workspace", "Permanent drive"], accent: "#A78BFA" },
    "internet-journey": { header: "How Data Travels the Globe", nodes: ["Your Device", "Packets", "Fiber Routers", "Destination"], sub: ["Sends message", "Tiny chunks", "Fastest lane", "Reassembles"], accent: "#38BDF8" },
    "website-request": { header: "One Second Website Loading", nodes: ["Browser URL", "DNS Lookup", "Web Server", "Rendered Page"], sub: ["You press Enter", "Finds IP", "HTML + CSS + JS", "Appears live"], accent: "#22D3EE" },
    "server-waiter": { header: "Client–Server Restaurant", nodes: ["Client App", "Order Sent", "Server 24/7", "Fresh Reply"], sub: ["Hungry guest", "HTTPS request", "Fetches data", "Served fast"], accent: "#A78BFA" },
    "datacenter-global": { header: "Inside a Real Data Center", nodes: ["Earth Building", "Server Racks", "Cooling + UPS", "Global Zones"], sub: ["Physical home", "1000s of servers", "Always chill", "Zero outage"], accent: "#38BDF8" },
    "elastic-scaling": { header: "Elastic Auto-Scaling", nodes: ["Calm Traffic", "Big Surge!", "Scale Up", "Scale Down"], sub: ["1 server", "10x visitors", "Extra servers on", "Save budget"], accent: "#22D3EE" },
    "cloud-history": { header: "Evolution of Computing", nodes: ["1960s Mainframe", "1990s Closets", "2006 Cloud", "Today: AI"], sub: ["Shared rooms", "Costly hardware", "On-demand web", "Launch fast"], accent: "#A78BFA" },
    "cloud-benefits": { header: "Why Companies Choose Cloud", nodes: ["Low Cost", "Global Speed", "Auto Backups", "Anywhere"], sub: ["Pay as you go", "Nearby regions", "Stay online", "Team access"], accent: "#34D399" },
    "service-models": { header: "Pizza As A Service Models", nodes: ["On-Prem", "IaaS", "PaaS", "SaaS"], sub: ["Manage all", "Rent VMs", "Bring code", "Open browser"], accent: "#A78BFA" },
    "deployment-models": { header: "Cloud Deployment Options", nodes: ["Public", "Private", "Hybrid", "Your Fit"], sub: ["Shared & cheap", "Single company", "Mix of both", "Pick wisely"], accent: "#38BDF8" },
    "virtualization-slice": { header: "Slicing Hardware Safely", nodes: ["1 Big Server", "Hypervisor", "VM Slices", "Isolation"], sub: ["Physical host", "Smart slicer", "Many mini-PCs", "Safe boxes"], accent: "#A78BFA" },
    "vm-specs": { header: "Building a Virtual Machine", nodes: ["Choose OS", "CPU + RAM", "Region", "Start VM"], sub: ["Ubuntu Linux", "Right-size it", "Close to users", "Live IP ready"], accent: "#38BDF8" },
    "os-bridge": { header: "Operating System Layers", nodes: ["User Apps", "Linux OS", "Drivers", "Hardware"], sub: ["Web & Python", "Resource boss", "Translators", "CPU & Disk"], accent: "#22D3EE" },
    "network-vpc": { header: "Private Cloud Neighborhood", nodes: ["Internet", "Firewall", "Public Subnet", "Private DB"], sub: ["Visitors", "Checks rules", "Web servers", "Safe data"], accent: "#A78BFA" },
    "ip-addressing": { header: "Digital Home Addresses", nodes: ["Name", "Public IP", "Private IP", "Routing"], sub: ["Easy to read", "Web-facing", "Internal VPC", "Exact delivery"], accent: "#38BDF8" },
    "dns-phonebook": { header: "DNS Phonebook Flow", nodes: ["Type Domain", "Ask DNS", "Get IP", "Connect"], sub: ["example.com", "Directory check", "10.0.1.14", "Page loads"], accent: "#22D3EE" },
    "firewall-guard": { header: "Smart Port Rules", nodes: ["Traffic", "Port 443", "Port 22", "Protected VM"], sub: ["Packets arrive", "HTTPS Allowed", "SSH Restricted", "Safe app"], accent: "#34D399" },
    "database-compare": { header: "SQL vs NoSQL Data", nodes: ["App Event", "SQL Table", "NoSQL Docs", "Backups"], sub: ["Order / Like", "Strict rows", "Flexible JSON", "Managed safe"], accent: "#A78BFA" },
    "aws-overview": { header: "Core AWS Services", nodes: ["EC2", "S3", "IAM", "CloudWatch"], sub: ["Servers", "Storage", "Security keys", "Monitoring"], accent: "#A78BFA" },
    "storage-bucket": { header: "Object Storage Lifecycle", nodes: ["Upload File", "Bucket", "Privacy Rule", "Global URL"], sub: ["PDF / HTML", "Organized", "Private/Public", "Fast fetch"], accent: "#38BDF8" },
    "iam-keys": { header: "IAM Security Basics", nodes: ["User Login", "MFA Check", "Role Policy", "Safe Access"], sub: ["Who are you?", "2nd lock", "Least privilege", "Audited"], accent: "#34D399" },
    "monitoring-watch": { header: "Observability & Alerts", nodes: ["Metrics", "Logs", "Dashboards", "Alert Ping"], sub: ["CPU & RAM", "Event clues", "Live charts", "Early warning"], accent: "#22D3EE" },
    "azure-overview": { header: "Microsoft Azure Structure", nodes: ["Resource Grp", "Azure VM", "Blob Store", "Entra ID"], sub: ["Project folder", "Compute", "Files & media", "Sign-in"], accent: "#38BDF8" },
    "gcp-overview": { header: "Google Cloud Platform", nodes: ["GCP Project", "Compute Eng", "Cloud Store", "BigQuery"], sub: ["Clean billing", "VMs on fiber", "Buckets", "Fast analytics"], accent: "#22D3EE" },
    "linux-terminal": { header: "Friendly Linux Commands", nodes: ["ls", "cd folder", "mkdir app", "cat notes"], sub: ["List files", "Move inside", "New folder", "Read file"], accent: "#34D399" },
    "python-cloud": { header: "Python Cloud Automation", nodes: ["Script", "Cloud SDK", "Task Runs", "Saved Time"], sub: ["Simple lines", "Talks to API", "Auto backup", "No chores"], accent: "#A78BFA" },
    "git-workflow": { header: "Git & GitHub Flow", nodes: ["Edit Files", "git commit", "git push", "Portfolio"], sub: ["Local work", "Save snapshot", "Upload online", "Share link"], accent: "#38BDF8" },
    "docker-box": { header: "Docker Containerization", nodes: ["App Code", "Dockerfile", "Image", "Container"], sub: ["Your project", "Simple recipe", "Blueprint", "Runs anywhere"], accent: "#22D3EE" },
    "k8s-fleet": { header: "Kubernetes Orchestration", nodes: ["Containers", "Pods", "Auto-Scale", "Self-Heal"], sub: ["App boxes", "Managed units", "Handle surge", "Restart bugs"], accent: "#A78BFA" },
    "devops-cicd": { header: "CI/CD Assembly Line", nodes: ["Plan & Code", "Auto Test", "Build Image", "Deploy Live"], sub: ["Small change", "Catch bugs", "Pack cleanly", "Zero drama"], accent: "#38BDF8" },
    "security-shield": { header: "Shared Responsibility Security", nodes: ["MFA", "Least Priv", "Encryption", "Safe Cloud"], sub: ["Strong login", "Min access", "Locked data", "Peace of mind"], accent: "#34D399" },
    "career-path": { header: "From Beginner to Cloud Job", nodes: ["Fundamentals", "Virtual Labs", "Projects", "Apply Calmly"], sub: ["Clear analogies", "Hands-on proof", "Live links", "Ready!"], accent: "#A78BFA" },
    "portfolio-showcase": { header: "Standing Out on GitHub", nodes: ["Problem", "Diagram", "Live Demo", "README"], sub: ["Clear goal", "Visual sketch", "Proof it runs", "Easy to read"], accent: "#38BDF8" },
    "interview-chat": { header: "STAR Interview Method", nodes: ["Situation", "Task", "Action", "Result"], sub: ["Context", "Your goal", "What you did", "Clear win"], accent: "#22D3EE" },
  };

  const cfg = stageConfigs[visualKey] || stageConfigs["cloud-benefits"];
  const xs = [110, 290, 470, 650];

  return (
    <svg ref={svgRef} viewBox="0 0 760 280" className="w-full h-full" aria-label={cfg.header}>
      <g opacity="0.14" stroke="#64748B" strokeWidth="0.6">
        {[60, 120, 180, 240].map((y) => (
          <line key={y} x1="0" y1={y} x2="760" y2={y} />
        ))}
        {[120, 240, 360, 480, 600].map((x) => (
          <line key={x} x1={x} y1="0" x2={x} y2="280" />
        ))}
      </g>

      <text x="380" y="38" textAnchor="middle" fill="#C4B5FD" fontSize="13.5" fontWeight="600">
        {cfg.header} · Scene {sceneIndex + 1} of 4
      </text>

      {/* Connector Arrows */}
      {[0, 1, 2].map((i) => {
        const activeEdge = i < sceneIndex;
        return (
          <line
            key={i}
            x1={xs[i] + 64}
            y1={142}
            x2={xs[i + 1] - 64}
            y2={142}
            stroke={activeEdge ? cfg.accent : "#253058"}
            strokeWidth="3.5"
            strokeDasharray="7 7"
            className={activeEdge ? dashClass : ""}
          />
        );
      })}

      {/* 4 Animated Stage Nodes */}
      {cfg.nodes.map((label, i) => {
        const active = i === sceneIndex;
        const passed = i < sceneIndex;
        return (
          <g key={label} opacity={active || passed ? 1 : 0.45}>
            {active && isPlaying && (
              <rect
                x={xs[i] - 68}
                y={82}
                width={136}
                height={120}
                rx="22"
                fill="none"
                stroke={cfg.accent}
                strokeWidth="2"
              >
                <animate attributeName="opacity" values="0.7;0.15;0.7" dur="1.8s" repeatCount="indefinite" />
              </rect>
            )}
            <rect
              x={xs[i] - 62}
              y={88}
              width={124}
              height={108}
              rx="18"
              fill={active ? "#19224A" : "#11172E"}
              stroke={active ? cfg.accent : passed ? "#34D399" : "#242E52"}
              strokeWidth={active ? "2.5" : "1.5"}
            />
            <text x={xs[i]} y="114" textAnchor="middle" fill={active ? cfg.accent : "#64748B"} fontSize="11" fontFamily="monospace">
              0{i + 1}
            </text>
            <text x={xs[i]} y="144" textAnchor="middle" fill="#FFFFFF" fontSize="13.5" fontWeight="600">
              {label}
            </text>
            <text x={xs[i]} y="168" textAnchor="middle" fill="#94A3B8" fontSize="11.5">
              {cfg.sub[i]}
            </text>
          </g>
        );
      })}

      {/* Traveling Data Pulse */}
      {isPlaying && (
        <circle r="6" fill={cfg.accent}>
          <animateMotion
            dur="4s"
            repeatCount="indefinite"
            path={`M${xs[0]} 226 L${xs[3]} 226`}
          />
        </circle>
      )}
      <line x1={xs[0]} y1="226" x2={xs[3]} y2="226" stroke="#1F2847" strokeWidth="2" />
      <text x="380" y="252" textAnchor="middle" fill="#7DD3FC" fontSize="11.5">
        {cfg.sub[sceneIndex]}
      </text>
    </svg>
  );
}
