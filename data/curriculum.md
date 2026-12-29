## DOMAIN 01 — Cybersecurity Fundamentals

### Security principles

- CIA triad
- Confidentiality
- Integrity
- Availability
- Authenticity
- Accountability
- Non-repudiation
- Threats
- Vulnerabilities
- Exploits
- Risk
- Likelihood
- Impact
- Attack surface
- Attack vectors
- Defence in depth
- Least privilege
- Zero Trust
- Security controls
- Preventive controls
- Detective controls
- Corrective controls

### Cyber threats

- Phishing
- Spear phishing
- Whaling
- Social engineering
- Malware
- Ransomware
- Denial of service
- Distributed denial of service
- Man-in-the-middle attacks
- Password attacks
- Insider threats
- Supply chain attacks
- Zero-day vulnerabilities
- Advanced persistent threats

### Security terminology

- CVE
- CWE
- CVSS
- CPE
- Security patches
- IOC
- IOA
- TTP
- False positives
- False negatives
- Security baselines

## DOMAIN 02 — Computer Networking

### Networking fundamentals

- OSI model and all seven layers
- TCP/IP model
- IPv4
- IPv6
- MAC addresses
- Public IP addresses
- Private IP addresses
- Subnetting
- CIDR
- TCP
- UDP
- TCP three-way handshake
- Ports
- Sockets
- Routing
- Switching
- NAT
- PAT

### Network protocols

- HTTP
- HTTPS
- DNS
- DHCP
- ARP
- ICMP
- FTP
- SFTP
- SSH
- Telnet
- SMTP
- POP3
- IMAP
- SMB
- LDAP
- SNMP
- TLS
- NTP

### Network infrastructure

- Routers
- Switches
- Firewalls
- Proxies
- Reverse proxies
- VPN
- VLAN
- DMZ
- Network segmentation
- IDS
- IPS
- WAF
- Network access control

### Network analysis

- Wireshark
- Nmap
- tcpdump
- Ping
- Traceroute
- nslookup
- dig
- Netstat
- ss
- Packet capture analysis

## DOMAIN 03 — Linux and Windows Security

### Linux fundamentals

- Linux file system
- Terminal commands
- File permissions
- File ownership
- Users and groups
- Root privileges
- sudo
- Processes
- Services
- Package management
- Environment variables
- SSH
- System logs
- Cron jobs

### Linux security

- Linux hardening
- SUID
- SGID
- Linux capabilities
- Privilege escalation concepts
- SELinux
- AppArmor
- iptables
- nftables
- Auditd
- File integrity monitoring

### Windows fundamentals

- Windows file system
- NTFS permissions
- Windows Registry
- Windows services
- Task Scheduler
- Local users and groups
- Event Viewer
- PowerShell
- Windows Defender
- Windows Firewall

### Active Directory

- Domains
- Forests
- Domain controllers
- Organizational units
- Group Policy
- Kerberos
- NTLM
- LDAP
- Service accounts
- Trust relationships
- Active Directory hardening
- Active Directory security assessment
- BloodHound fundamentals
- Identity threat detection

## DOMAIN 04 — Programming and Security Automation

### Python

- Variables
- Data types
- Data structures
- Functions
- Modules
- File handling
- Exception handling
- Regular expressions
- HTTP requests
- JSON processing
- CSV processing
- Socket programming fundamentals
- Log parsing
- Security automation
- Security report generation

### Scripting

- Bash
- PowerShell
- Pipelines
- Redirection
- Process automation
- System administration scripts

### Programming for security

- JavaScript
- SQL
- HTML
- DOM
- C fundamentals
- C++ fundamentals
- Memory management
- Git
- GitHub
- API integration
- Secure coding
- Automated security testing

## DOMAIN 05 — Cryptography

### Fundamentals

- Plaintext
- Ciphertext
- Symmetric encryption
- Asymmetric encryption
- AES
- RSA
- ECC
- Hashing
- SHA-256
- SHA-3
- Salting
- Password hashing
- HMAC
- Digital signatures

### Applied cryptography

- Public keys
- Private keys
- PKI
- Digital certificates
- Certificate authorities
- TLS handshake
- Certificate validation
- Key exchange
- Key management
- Encryption at rest
- Encryption in transit

### Advanced cryptography

- Cryptographic attack concepts
- Secure random number generation
- Forward secrecy
- Hardware security modules
- Post-quantum cryptography
- Cryptographic implementation auditing

## DOMAIN 06 — Ethical Hacking and Penetration Testing

### Methodology

- Authorization
- Rules of engagement
- Scope definition
- Black-box testing
- White-box testing
- Grey-box testing
- Reconnaissance
- Enumeration
- Vulnerability assessment
- Controlled exploitation in authorized labs
- Impact validation
- Reporting
- Retesting

### Reconnaissance and OSINT

- Passive reconnaissance
- Active reconnaissance
- DNS enumeration
- Asset discovery
- Public information analysis
- Technology fingerprinting
- Shodan fundamentals
- theHarvester fundamentals

### Vulnerability assessment

- Port scanning
- Service identification
- Vulnerability scanning
- Manual verification
- Nessus
- OpenVAS
- Nuclei
- False-positive validation
- Severity classification

### Network penetration testing

- Network service vulnerabilities
- SMB security
- SSH security
- FTP security
- Password auditing in authorized labs
- Metasploit fundamentals
- Privilege escalation fundamentals
- Network segmentation validation

### Advanced Red Team

- Adversary emulation
- Red Team engagement planning
- Enterprise attack paths
- Active Directory attack simulation
- Lateral movement concepts
- Command and control concepts
- Operational security
- Authorized social engineering assessment
- Detection validation
- Red Team reporting

## DOMAIN 07 — Web Application Security

### Web fundamentals

- HTTP methods
- HTTP status codes
- HTTP headers
- Cookies
- Sessions
- Same-origin policy
- CORS
- Content Security Policy
- Browser developer tools
- Burp Suite Proxy
- Burp Suite Repeater

### Injection vulnerabilities

- SQL injection
- NoSQL injection
- OS command injection
- LDAP injection
- Server-side template injection
- Cross-site scripting
- Reflected XSS
- Stored XSS
- DOM-based XSS

### Authentication and authorization

- Broken authentication
- Weak password policies
- Session management flaws
- JWT security
- OAuth security
- MFA security
- IDOR
- Broken access control
- Horizontal privilege escalation
- Vertical privilege escalation
- Password reset vulnerabilities

### Server-side vulnerabilities

- SSRF
- Path traversal
- Local file inclusion
- Remote file inclusion
- Insecure file uploads
- XXE
- Insecure deserialization
- Information disclosure
- Security misconfiguration

### Advanced web security

- CSRF
- Clickjacking
- HTTP request smuggling
- HTTP host header attacks
- Web cache poisoning
- Web cache deception
- Prototype pollution
- Race conditions
- Business logic vulnerabilities
- WebSocket security
- DOM security

### Standards and reporting

- OWASP Top 10
- OWASP WSTG
- OWASP ASVS
- Manual security testing
- Automated DAST
- Vulnerability evidence
- Remediation recommendations
- Security regression testing

## DOMAIN 08 — API Security

### API fundamentals

- REST
- GraphQL
- SOAP
- API authentication
- API authorization
- API keys
- Bearer tokens
- OAuth 2.0
- OpenID Connect
- Postman
- OpenAPI

### OWASP API Security

- Broken object-level authorization
- Broken authentication
- Broken object property-level authorization
- Unrestricted resource consumption
- Broken function-level authorization
- Sensitive business flow abuse
- SSRF
- Security misconfiguration
- Improper inventory management
- Unsafe consumption of APIs

### Advanced API security

- GraphQL security
- Mass assignment
- Rate limiting
- API gateways
- Schema validation
- Webhook security
- Replay protection
- Idempotency
- API versioning security
- API fuzz testing

## DOMAIN 09 — Mobile Application Security

### Mobile fundamentals

- Android architecture
- iOS architecture
- APK structure
- Application permissions
- Application sandboxing
- Android Manifest
- Mobile authentication
- Flutter security

### Mobile security assessment

- Insecure local storage
- Sensitive data leakage
- Insecure network communication
- Certificate pinning concepts
- WebView security
- Deep link security
- Hardcoded secrets
- Mobile API security
- OWASP MASVS
- OWASP MASTG

### Mobile security tools

- MobSF
- JADX
- APKTool
- ADB
- Frida
- Android emulator security labs
- Static APK analysis
- Dynamic application analysis

## DOMAIN 10 — SOC and Defensive Security

### SOC fundamentals

- SOC architecture
- SOC analyst levels
- Security monitoring
- Security events
- Security incidents
- Alert triage
- Incident classification
- Alert prioritization
- Escalation procedures
- SOC playbooks

### SIEM

- Log collection
- Log normalization
- Log correlation
- SIEM dashboards
- Alert rules
- Splunk
- Wazuh
- Elastic Security
- Microsoft Sentinel

### Log analysis

- Windows event logs
- Linux authentication logs
- Firewall logs
- DNS logs
- Proxy logs
- Web server logs
- Application logs
- Cloud audit logs
- Authentication failure analysis
- Suspicious process analysis

### Endpoint and network defence

- Antivirus
- EDR
- XDR
- NDR
- IDS
- IPS
- Snort
- Suricata
- Sysmon
- Endpoint hardening
- Endpoint isolation
- Email security
- Data loss prevention

## DOMAIN 11 — Threat Intelligence and Threat Hunting

### Threat intelligence

- Strategic intelligence
- Tactical intelligence
- Operational intelligence
- Technical intelligence
- IOCs
- IOAs
- Threat actors
- TTPs
- MITRE ATT&CK
- Cyber Kill Chain
- Diamond Model

### Intelligence tools

- VirusTotal
- AbuseIPDB
- AlienVault OTX
- MISP
- STIX
- TAXII
- Threat intelligence feeds
- Indicator enrichment

### Threat hunting

- Hypothesis-driven hunting
- Baseline behaviour
- Anomaly detection
- Endpoint telemetry
- Network telemetry
- Threat hunting queries
- Persistence detection
- Hunt documentation
- Detection improvement

## DOMAIN 12 — Incident Response

### Incident response lifecycle

- Preparation
- Detection
- Analysis
- Containment
- Eradication
- Recovery
- Post-incident review
- Incident severity
- Incident communication

### Incident investigation

- Phishing investigation
- Ransomware investigation
- Compromised account investigation
- Data breach investigation
- Malware alert investigation
- Suspicious network traffic investigation
- Incident timeline creation
- Root cause analysis

### Incident response operations

- Incident response playbooks
- Evidence preservation
- Chain of custody
- Host isolation
- Credential revocation
- Backup and recovery
- Business continuity
- SOAR fundamentals
- Tabletop exercises

## DOMAIN 13 — Digital Forensics

### Forensic fundamentals

- Digital evidence
- Chain of custody
- Forensic imaging
- Evidence hashing
- Write blockers
- File system analysis
- Deleted file recovery
- Timeline analysis

### Computer forensics

- Disk forensics
- Memory forensics
- Windows Registry forensics
- Browser forensics
- USB device artefacts
- Email forensics
- Linux artefacts
- Autopsy
- FTK Imager
- Volatility

### Advanced forensics

- Network forensics
- Mobile forensics
- Cloud forensics
- Ransomware forensics
- Anti-forensics concepts
- Forensic report writing
- Evidence admissibility fundamentals

## DOMAIN 14 — Malware Analysis and Reverse Engineering

### Malware fundamentals

- Viruses
- Worms
- Trojans
- Ransomware
- Spyware
- Rootkits
- Botnets
- Fileless malware
- Malware behaviour
- Isolated analysis environments

### Static analysis

- File hashes
- File signatures
- Strings analysis
- PE file format
- ELF file format
- Imported functions
- Entropy analysis
- YARA
- Packing concepts
- Obfuscation concepts

### Dynamic analysis

- Sandbox analysis
- Process monitoring
- Registry monitoring
- File system monitoring
- Network behaviour analysis
- Malware indicators
- REMnux
- FLARE-VM

### Reverse engineering

- Assembly fundamentals
- CPU registers
- Stack
- Heap
- Disassembly
- Debugging
- Ghidra
- IDA Free
- x64dbg
- Control flow analysis
- Binary vulnerability fundamentals

## DOMAIN 15 — Cloud Security

### Cloud fundamentals

- IaaS
- PaaS
- SaaS
- Shared responsibility model
- Cloud networking
- Virtual machines
- Object storage
- Cloud databases
- Cloud IAM
- Cloud encryption
- Cloud logging

### AWS security

- AWS IAM
- VPC security
- Security groups
- Network ACLs
- S3 security
- KMS
- CloudTrail
- GuardDuty
- Security Hub
- AWS Config
- Secrets Manager

### Azure security

- Microsoft Entra ID
- Azure RBAC
- Network security groups
- Azure Key Vault
- Defender for Cloud
- Microsoft Sentinel
- Azure Policy
- Azure Monitor

### GCP security

- Google Cloud IAM
- VPC security
- Cloud Storage security
- Cloud KMS
- Security Command Center
- Cloud Audit Logs
- Organization policies

### Cloud security assessment

- Public storage exposure
- Excessive IAM permissions
- Cloud misconfigurations
- CSPM
- CWPP
- CNAPP
- Prowler
- Cloud incident response
- Cloud threat modelling

## DOMAIN 16 — DevSecOps and Container Security

### DevSecOps fundamentals

- Secure SDLC
- Shift-left security
- CI/CD security
- GitHub Actions security
- Security gates
- Security regression tests
- Infrastructure as Code

### Automated security testing

- SAST
- DAST
- SCA
- IAST
- Secret scanning
- Dependency scanning
- SBOM
- Semgrep
- SonarQube
- Gitleaks
- Trivy
- OWASP ZAP automation

### Docker security

- Container isolation
- Image scanning
- Secure Dockerfiles
- Non-root containers
- Container capabilities
- Container secrets
- Runtime security
- Container registries

### Kubernetes security

- Kubernetes RBAC
- Pod Security Standards
- Network policies
- Secrets management
- Admission controllers
- Kubernetes audit logs
- Cluster hardening
- Falco
- Kubernetes supply chain security

### Software supply chain security

- Dependency integrity
- Package signing
- Artifact signing
- Build provenance
- SLSA
- Dependency confusion concepts
- Typosquatting concepts
- Third-party dependency risk

## DOMAIN 17 — Application and Database Security Engineering

### Secure application development

- Input validation
- Output encoding
- Parameterized queries
- Secure error handling
- Secure session management
- Secure file handling
- Secrets management
- Security headers
- Secure configuration
- Secure code review

### Database security

- Database authentication
- Database authorization
- RBAC
- Row Level Security
- SQL injection prevention
- Tenant isolation
- Database encryption
- Database audit logs
- Backup security
- PostgreSQL security
- Supabase security

### Identity and access management

- Identification
- Authentication
- Authorization
- Accounting
- RBAC
- ABAC
- MFA
- SSO
- SAML
- OAuth 2.0
- OpenID Connect
- Privileged access management
- Identity lifecycle
- Service identities

### Security architecture

- Threat modelling
- STRIDE
- Attack trees
- Trust boundaries
- Data flow diagrams
- Secure architecture reviews
- Zero Trust architecture
- Security design patterns
- Security requirements
- Privacy by design

## DOMAIN 18 — Purple Team and Detection Engineering

### Purple Team fundamentals

- Red and Blue Team collaboration
- Adversary emulation planning
- MITRE ATT&CK mapping
- Security control validation
- Detection coverage assessment
- Authorized attack simulation

### Detection engineering

- Detection rule development
- Sigma rules
- YARA rules
- SIEM correlation rules
- Behaviour-based detection
- Detection testing
- False-positive reduction
- Detection tuning
- Detection coverage metrics

### Advanced security validation

- Breach and attack simulation
- Atomic Red Team
- MITRE CALDERA fundamentals
- Detection-as-code
- Continuous security validation
- Purple Team reporting

## DOMAIN 19 — Governance, Risk and Compliance

### Governance

- Security policies
- Security standards
- Security procedures
- Security governance
- Roles and responsibilities
- Security awareness
- Asset classification

### Risk management

- Risk identification
- Risk assessment
- Risk treatment
- Risk register
- Qualitative risk analysis
- Quantitative risk analysis
- Third-party risk
- Residual risk
- Business impact analysis

### Standards and frameworks

- ISO 27001
- ISO 27002
- NIST CSF
- NIST SP 800-53
- CIS Controls
- CIS Benchmarks
- SOC 2
- PCI DSS
- COBIT

### Privacy and compliance

- GDPR
- India DPDP Act
- CERT-In directions
- Data retention
- Data classification
- Data protection
- Security auditing
- Compliance evidence
- Business continuity
- Disaster recovery
- RPO
- RTO

## DOMAIN 20 — Wireless, IoT and OT Security

### Wireless security

- Wi-Fi architecture
- 802.11
- WPA2
- WPA3
- Wireless authentication
- Rogue access point concepts
- Evil twin concepts
- Wireless monitoring
- Wireless network hardening

### IoT security

- IoT architecture
- Embedded device security
- Firmware analysis
- MQTT security
- Device authentication
- Secure boot
- Firmware update security
- Hardware interfaces
- IoT threat modelling

### OT and ICS security

- Industrial control systems
- SCADA
- PLC fundamentals
- Industrial protocols
- IT versus OT security
- Industrial network segmentation
- IEC 62443
- Industrial incident response

## DOMAIN 21 — AI and Machine Learning Security

### AI security fundamentals

- AI threat modelling
- Adversarial machine learning
- Data poisoning
- Model evasion
- Model extraction
- Membership inference
- Training data privacy

### LLM application security

- Direct prompt injection
- Indirect prompt injection
- Sensitive information disclosure
- Insecure output handling
- Excessive agency
- RAG security
- Vector database security
- AI tool permission boundaries
- OWASP Top 10 for LLM Applications

### Advanced AI security

- AI Red Teaming
- Model supply chain security
- AI security evaluations
- AI agent security
- AI monitoring
- Secure AI deployment
- MITRE ATLAS
- AI governance

## DOMAIN 22 — Professional Skills and Career Preparation

### Security documentation

- VAPT report writing
- Executive summaries
- Technical vulnerability reports
- CVSS scoring
- Proof-of-concept documentation
- Remediation guidance
- Retesting reports
- Incident reports

### Practical portfolio

- Web application security assessment
- API security assessment
- Network analysis project
- SOC investigation project
- DevSecOps pipeline
- Cloud security assessment
- Integrated security engineering project
- GitHub portfolio

### Career preparation

- Cybersecurity resume
- LinkedIn profile
- Technical interview questions
- Scenario-based interviews
- Practical security assessments
- CTF participation
- Responsible disclosure
- Cybersecurity job applications
