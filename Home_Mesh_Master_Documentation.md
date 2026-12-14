# HomeMesh: Master Project Documentation & Review Specification

> **Single Source of Truth (SSOT) Technical Knowledge Base**  
> **Prepared for:** Final-Year Engineering Capstone Defense & Project Review Panel  
> **Project Repository:** `Madhav-sp/HomeMesh`  
> **Documentation Version:** 1.0.0 (Production-Grade Academic Edition)  
> **Target Review Audience:** Faculty Evaluation Committee, External Technical Reviewers, and System Design Evaluators

---

## Table of Contents

1. [Project Title and Overview](#1-project-title-and-overview)
2. [Abstract](#2-abstract)
3. [Introduction](#3-introduction)
4. [Problem Statement](#4-problem-statement)
5. [Objectives](#5-objectives)
6. [Existing System vs. Proposed System](#6-existing-system-vs-proposed-system)
7. [System Requirements](#7-system-requirements)
8. [Technology Stack](#8-technology-stack)
9. [System Architecture of the Proposed System](#9-system-architecture-of-the-proposed-system)
10. [Entity-Relationship (ER) Diagram & Data Model](#10-entity-relationship-er-diagram--data-model)
11. [Data Flow Diagrams (DFD Level 0, Level 1, Level 2)](#11-data-flow-diagrams-dfd)
12. [System Flowcharts](#12-system-flowcharts)
13. [Use Case Diagrams & Specifications](#13-use-case-diagrams--specifications)
14. [Algorithms and Techniques Implemented](#14-algorithms-and-techniques-implemented)
15. [Detailed Module Explanation](#15-detailed-module-explanation)
16. [Comprehensive API & Database Documentation](#16-comprehensive-api--database-documentation)
17. [Security Analysis & Threat Modeling](#17-security-analysis--threat-modeling)
18. [Scalability & Production Architecture](#18-scalability--production-architecture)
19. [Deployment Architecture](#19-deployment-architecture)
20. [Testing and Evaluation](#20-testing-and-evaluation)
21. [Expected Output & Demonstrated Behavior](#21-expected-output--demonstrated-behavior)
22. [Real-World Use Cases](#22-real-world-use-cases)
23. [Market Potential & Commercial Feasibility](#23-market-potential--commercial-feasibility)
24. [Advantages and Limitations](#24-advantages-and-limitations)
25. [Future Enhancements Roadmap](#25-future-enhancements-roadmap)
26. [Project Feasibility Study](#26-project-feasibility-study)
27. [Conclusion](#27-conclusion)
28. [References (Verified Academic & Industry Citations)](#28-references)
29. [Information Requiring Confirmation](#29-information-requiring-confirmation)
30. [Executive Summary & Viva Voce Preparation](#30-executive-summary--viva-voce-preparation)

---

## 1. Project Title and Overview

### Project Metadata
* **Project Name:** HomeMesh
* **Project Category:** Distributed Systems, Edge Computing, Private Cloud Infrastructure, and Autonomic Resource Management
* **Domain:** Computer Science and Engineering (Distributed Operating Environments & Cloud Virtualization)
* **Status:** Functional Core Prototype (Fully operational FastAPI backend, Python AsyncIO agent daemon, React 19 SPA dashboard, and PostgreSQL/Redis persistence)

### Project Purpose
HomeMesh is a lightweight, distributed personal cloud platform designed to aggregate unused compute capacity, volatile and non-volatile storage, and local hardware accelerators (GPUs, Neural Processing Units, and local Large Language Model runtimes) across an individual's or household's heterogeneous computing devices. Instead of forcing consumers to surrender raw personal data and pay monthly recurring fees to centralized public cloud providers (e.g., Google Drive, AWS, Microsoft OneDrive), HomeMesh organizes personal laptops, desktop workstations, single-board computers (Raspberry Pis), and Network-Attached Storage (NAS) units into a private, unified mesh cloud.

### Motivation
Every modern household contains substantial idle computational power and multi-terabyte storage reserves distributed across devices that remain active or on standby for hours each day. Concurrently, users face:
1. **Escalating Cloud Subscriptions:** Recurring tiered subscription costs for cloud storage and compute.
2. **Data Privacy and Sovereignty Risks:** Centralized cloud platforms inspect, train AI models on, or expose private personal media and confidential files to breaches.
3. **High Latency for Local Operations:** Uploading a large file from a phone to a cloud server in another state simply to access it on a laptop sitting 2 meters away on the same Local Area Network (LAN) is bandwidth-inefficient.
4. **Hardware Underutilization:** Powerful multi-core desktop CPUs and dedicated consumer GPUs (e.g., NVIDIA RTX series) remain 90% idle during routine office and web browsing tasks.

HomeMesh solves these challenges by turning personal consumer devices into an orchestrated, self-healing, peer-aware private cloud infrastructure.

### The Problem in Detail
Consumer data creation has outpaced local storage management tools. Users either manually transfer files via USB drives, maintain fragmented local backup copies, or default to monolithic cloud storage. When users attempt local distributed computing or self-hosting, they encounter enterprise-grade software (Kubernetes, Ceph, OpenStack) that is excessively complex, resource-heavy, and fragile for consumer-grade networks with dynamic IP addresses and intermittent device connectivity.

### The Proposed Solution
HomeMesh introduces a three-tier architecture:
* **The HomeMesh Central Hub (FastAPI Orchestrator):** Maintains system state, metadata, authentication, heartbeat tracking, offline device detection, job queueing, and multi-node compute scheduling.
* **The HomeMesh Node Daemon (Python Agent):** A zero-configuration daemon deployed on consumer hardware that continuously monitors physical resource metrics (CPU, RAM, Disks, GPUs via NVML/WMIC, Ollama AI models), pulls pending file transfers, synchronizes image repositories, and executes sandboxed computational tasks.
* **The HomeMesh Operations Console (React 19 Dashboard):** A responsive, dark-mode, real-time administrative interface offering topological network visualization, device telemetry charts, direct file delivery across nodes, photo gallery aggregation with redundancy protection, and distributed compute job dispatching.

### Explanations at Multiple Depths

#### 1. One-Sentence Explanation
> "HomeMesh transforms your personal laptops, desktops, and home servers into a private, secure distributed cloud that aggregates idle storage and compute power under your total control."

#### 2. Thirty-Second Pitch
> "Most people pay monthly subscriptions to cloud providers while their home desktops, laptops, and hard drives sit idle. HomeMesh is an open, private cloud platform that links all your household devices together. With a simple 6-digit pairing code, your devices join a private mesh. HomeMesh monitors their health, syncs and protects your photos across machines with automatic failover, transfers files directly between devices, and distributes heavy compute and local AI tasks to whichever machine has the lowest CPU load or best GPU. Your data stays on your hardware, with zero subscription fees."

#### 3. One-Minute Explanation for Faculty Review Panel
> "Good morning, respected members of the panel. Our project, HomeMesh, addresses the critical challenges of data sovereignty, escalating cloud costs, and hardware underutilization in personal computing. While enterprise distributed systems like Kubernetes and Ceph manage datacenter hardware, no lightweight solution exists for consumer-grade heterogeneous devices.
> HomeMesh establishes an intelligent orchestrator and lightweight agent architecture. The backend, built with FastAPI, PostgreSQL, and Redis, coordinates device state using a cryptographically secure token-pairing mechanism and a dynamic heartbeat monitor. The agent daemon runs on member nodes, using non-blocking AsyncIO loops to monitor system vitals, detect GPUs and local Ollama LLMs, synchronize media, and execute distributed compute jobs.
> Crucially, HomeMesh features automatic multi-node photo replica failover—if a primary device goes offline, the system seamlessly routes download requests to replica nodes—and an intelligent compute scheduler that dispatches tasks based on live CPU load and hardware capability filters. The entire system is managed through a modern React dashboard featuring real-time resource telemetry."

#### 4. Detailed Technical Explanation
> HomeMesh is an asynchronous, metadata-coordinated distributed computing and storage platform designed for heterogeneous, intermittently connected edge environments.
> The architectural design decouples the control and metadata plane from the distributed execution plane. The control plane implements a RESTful service layer atop FastAPI 0.141 and SQLAlchemy 2.0 ORM, backed by PostgreSQL 17 relational storage and Redis 8 in-memory caching. Device onboarding utilizes a cryptographically random, time-bounded 6-digit pairing code that exchanges node-reported hardware identifiers for a 32-byte URL-safe cryptographic token. The backend stores only the SHA-256 hash of this token, ensuring that even a database dump cannot compromise node authentication.
> The agent daemon executes four concurrent, non-interfering AsyncIO worker loops: (1) an autonomic heartbeat loop transmitting hardware telemetry and refreshing GPU/AI runtime capabilities; (2) a storage and photo synchronization worker that parses local media directories, reports metadata, and uploads unbacked files; (3) an inbound file transfer worker executing pull-based direct delivery; and (4) a distributed compute worker that claims queued tasks via lease-based optimistic concurrency, executes jobs within isolated subprocesses or local LLM execution environments (Ollama), and returns execution telemetry. Fault tolerance is guaranteed through an asynchronous background monitor that flags nodes offline after 30 seconds of missed heartbeats and recovers crashed compute jobs whose 2-minute leases have expired.

---

## 2. Abstract

In the contemporary computing landscape, individuals generate massive volumes of multimedia data and require computational resources for data-intensive processing and local artificial intelligence execution. However, reliance on centralized public cloud storage and hyperscaler compute infrastructures presents acute challenges concerning recurring financial overhead, bandwidth exhaustion, and catastrophic data privacy exposures. Conversely, millions of personal computers, consumer laptops, single-board computers, and network-attached storage units remain idle, with over 80% of their operational capacity squandered. 

This project introduces **HomeMesh**, a secure, lightweight distributed home cloud platform engineered to transform heterogeneous personal hardware into a unified, autonomic computing and storage cooperative. HomeMesh implements a decoupled control-plane/data-plane paradigm comprising a FastAPI orchestration hub, an event-driven Python client agent daemon, and a high-performance React 19 single-page administration interface. The system features a zero-trust cryptographic pairing protocol using SHA-256 token hashing, dynamic hardware telemetry aggregation via non-blocking hardware probes, and a 30-second staleness detection engine. 

For distributed storage, HomeMesh implements an automated photo synchronization pipeline with multi-node replica management, providing seamless fallback to redundant replica nodes when primary hardware becomes unavailable. For distributed compute, HomeMesh implements a greedy load-aware scheduling algorithm capable of evaluating live CPU load, physical RAM constraints, dedicated GPU acceleration, and local Large Language Model runtime availability (Ollama). Benchmarked workloads demonstrate secure execution of CPU sieves, cryptographic hashing routines, sandboxed Python scripts, and local neural inference without exposing host operating systems to arbitrary code injection. The result is a resilient, subscription-free, private cloud architecture delivering local data sovereignty and practical distributed computing for personal and small-office environments.

---

## 3. Introduction

### Background
Over the past two decades, computing has experienced an aggressive shift from decentralized personal computing to hyper-centralized cloud services. While centralized infrastructure provides high availability and managed elasticity, it has created unprecedented dependency on a handful of monopolistic cloud providers. Users pay recurring subscription fees for basic storage tiers (Google One, iCloud, Dropbox) and compute services, while their personal devices—equipped with multi-core x86/ARM processors, high-speed NVMe solid-state drives, and dedicated graphics cards—spend the vast majority of their operational lifecycles idling in low-power states.

### Current Approaches & Limitations
1. **Commercial Cloud Storage (Google Drive, OneDrive, AWS S3):**
   * *High Total Cost of Ownership:* Recurring operational expenditure scaling with data volume.
   * *Privacy Invasions:* Automated scanning of user images and documents for telemetry, advertising, or model training.
   * *Bandwidth Bottlenecks:* Synchronizing local gigabyte-scale datasets requires round-trip routing across WAN connections, consuming ISP data caps.
2. **Enterprise Self-Hosted Infrastructure (Kubernetes, Ceph, OpenStack):**
   * *Prohibitive Operational Complexity:* Requires deep DevOps domain knowledge, dedicated static IP routing, and complex container networking overlays (CNI).
   * *Heavy Resource Footprint:* Control planes alone consume gigabytes of RAM, rendering them non-viable on older laptops or Raspberry Pis.
   * *Intolerance to Node Volatility:* Datacenter distributed filesystems assume predictable node uptime and penalize transient disconnects with heavy re-balancing storms.
3. **Consumer NAS Operating Systems (Synology DSM, TrueNAS, Unraid):**
   * *Hardware Lock-In:* Require dedicated server hardware or proprietary appliance purchases.
   * *Storage-Centric Only:* Lack native, load-balanced distributed compute task scheduling and dynamic AI accelerator pooling across arbitrary consumer OS platforms.

### The HomeMesh Contribution
HomeMesh bridges the gap between complex enterprise distributed systems and simple consumer file-sharing utilities. It provides:
* **Zero-Friction Device Pairing:** Any machine running Windows, Linux, or macOS can join the user's private cloud within 10 seconds using a one-time 6-digit numeric handshake.
* **Autonomic Health and Resource Telemetry:** Granular monitoring of CPU frequency, thread distribution, RAM allocation, disk partition utilization, GPU VRAM, and AI models.
* **Resilient Distributed Storage with Automatic Replica Failover:** Seamless primary-to-replica failover when fetching user photos from offline nodes.
* **Heterogeneous Distributed Compute Pooling:** A dynamic task scheduler capable of dispatching batch computational workloads and local AI inference prompts to nodes based on real-time resource availability.
* **Decoupled Security Boundary:** Client daemons never open listening ports to the public Internet, utilizing an outbound-polling and secure token architecture that bypasses firewall and NAT configuration hurdles.

---

## 4. Problem Statement

### Formal Engineering Problem Statement
> *"Existing personal data storage and computing paradigms force users into a dichotomy between cost-prohibitive, privacy-invasive centralized public clouds and excessively complex, enterprise-oriented self-hosted clusters. There is an absence of an ultra-lightweight, zero-configuration distributed framework capable of aggregating heterogeneous consumer devices (running diverse operating systems and subject to unpredictable offline transitions) into a unified, secure storage mesh and load-balanced computational pool without requiring public IP addresses, router port-forwarding, or root-level host privileges."*

### Verified Engineering Challenges vs. Assumptions

| Domain | Verified Challenge (Evidenced in Code) | Engineering Resolution in HomeMesh | Validation Status |
| :--- | :--- | :--- | :--- |
| **NAT / Firewall Traversal** | Consumer devices sit behind symmetric NATs and ISP firewalls, preventing direct inbound peer connections without complex hole punching. | HomeMesh utilizes an outbound client polling architecture (`httpx` async calls to central hub). Member nodes never expose open inbound ports. | **Implemented & Verified** |
| **Node Churn & Volatility** | Laptops close lids, desktops sleep, and network connections drop without warning. | Background monitor evaluates heartbeat timestamps every 30s. Offline nodes are isolated. Compute jobs hold 2-minute leases; if a node crashes, lease expires and the orchestrator resets the job to `queued`. | **Implemented & Verified** |
| **Arbitrary Code Execution Risk** | Allowing remote task execution on member personal computers exposes the host operating system to malicious destruction or privilege escalation. | Whitelisted job types (`ALLOWED_JOB_TYPES`), execution in isolated temporary directory subprocesses with strict execution timeouts, output size capping (100 KB), and minimal environment variable inheritance. | **Implemented & Verified** |
| **Storage Redundancy vs. Capacity** | Consumer hard drives fail, leading to permanent data loss if files reside on single devices. | Photo replication table (`photo_replicas`) and automatic download failover route user requests to active replica nodes if the primary node is unreachable. | **Implemented & Verified** |
| **P2P Direct LAN Transfers** | Routing multi-gigabyte transfers through the central cloud hub consumes server bandwidth and adds latency. | Currently, transfers upload to the hub staging store and are downloaded by the target agent. Pure peer-to-peer WebRTC/Direct-TCP transport is planned for v2. | **Partially Implemented (Staged Hub Model Verified; Direct P2P Proposed)** |

---

## 5. Objectives

### Primary Objectives
1. **Develop an Autonomous Control Plane:** Construct a high-throughput, async REST API orchestrating device registration, health tracking, metadata persistence, and job scheduling.
2. **Engineer a Cross-Platform Client Daemon:** Implement a lightweight, background agent in Python capable of running daemonized on Windows, macOS, and Linux with minimal system footprint (< 50 MB idle RAM).
3. **Establish Zero-Configuration Node Pairing:** Design a secure pairing workflow using short-lived 6-digit numeric codes and cryptographically random SHA-256 hashed bearer tokens.
4. **Deploy an Interactive Administrative Dashboard:** Create a responsive Single Page Application (SPA) displaying live network topology, real-time telemetry charts, photo galleries, file delivery status, and compute dispatch controls.

### Secondary Objectives
1. **Implement Storage Pooling & Partition Awareness:** Collect physical mount point and disk partition metrics across nodes to give users unified visibility into total mesh capacity.
2. **Provide Fault-Tolerant Media Redundancy:** Build a replica tracking engine that allows users to create redundant copies of photos across distinct hardware nodes and verify failover resilience.
3. **Enable Hardware Acceleration Detection:** Autonomously probe host hardware for NVIDIA GPUs (via NVML / nvidia-smi) and Windows video controllers (WMIC) to expose hardware acceleration to the orchestrator.

### Technical Objectives
1. **Sub-30-Second Failure Detection:** Implement an asynchronous heartbeat monitor ensuring nodes that disconnect are marked `offline` within 30 seconds.
2. **Lease-Based Job Recovery:** Prevent distributed compute deadlocks by enforcing 2-minute leases on claimed tasks, automatically reclaiming abandoned jobs.
3. **Greedy Load-Aware Compute Dispatch:** Construct an algorithm sorting candidates by live CPU utilization while enforcing strict boolean constraints for GPU and local AI runtime availability.

### Future Objectives
1. **End-to-End Encrypted Peer-to-Peer Transport:** Implement WebSockets/WebRTC data channels for direct node-to-node transfers without hub staging.
2. **Automated Erasure Coding (Reed-Solomon):** Transition from whole-file replication to block-level erasure coding ($k+m$ chunks) across storage nodes.
3. **Distributed Model Parallelism:** Split large neural network layers across multiple mesh nodes for distributed tensor evaluation.

---

## 6. Existing System vs. Proposed System

| Feature / Dimension | Centralized Commercial Cloud (Google Drive / AWS) | Traditional Enterprise Self-Hosted (Ceph / Kubernetes) | Conventional Consumer NAS (Synology / QNAP) | **Proposed HomeMesh Platform** | Verification Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Financial Model** | Recurring monthly/annual subscription fees; scales aggressively with capacity. | High upfront server hardware costs + significant sysadmin time. | High upfront appliance purchase ($300–$1500) + proprietary hard drives. | **Zero software subscription; leverages 100% existing consumer hardware.** | **Verified** |
| **Data Privacy & Sovereignty** | Data stored on 3rd-party servers; subject to terms of service, AI scraping, and subpoenas. | Absolute privacy; full owner control over hardware and keys. | Absolute privacy within local network; potential cloud relay vulnerabilities. | **Absolute privacy; files reside exclusively on user-owned physical hardware.** | **Verified** |
| **Hardware Heterogeneity** | Homogeneous datacenter virtualization (AWS EC2 / GCP Compute Engine). | Requires standardized Linux distributions, fixed network topology, and static IPs. | Bound to specific hardware enclosures and proprietary RAID controller architectures. | **Arbitrary mix of Windows PCs, macOS laptops, Linux boxes, and Raspberry Pis.** | **Verified** |
| **Setup Complexity** | Trivial (Email registration + credit card). | Extremely High (Networking, DNS, certificates, CNI, storage drivers, CLI configuration). | Moderate (Web wizard setup, router port forwarding, DDNS configuration). | **Extremely Low (Web login + one-time 6-digit numeric pairing code on client).** | **Verified** |
| **Network Configuration** | Outbound HTTPS; no local router configuration needed. | Inbound firewall holes, static IP assignment, reverse proxies, and VPN tunnels. | Requires UPnP or router port forwarding (80/443/5000) or vendor relay. | **Pure outbound polling; zero router reconfiguration, port forwarding, or public IP needed.** | **Verified** |
| **Compute Execution** | Cloud VM provisioning (pay-per-hour / pay-per-second). | High-end container orchestration via Pod scheduling and resource quotas. | Extremely limited (Low-power NAS CPUs; basic Docker container support). | **Distributed task execution across idle consumer desktop CPUs, GPUs, and local LLMs.** | **Verified** |
| **Failure Recovery** | Managed by cloud SLA (multi-region availability zones). | Complex automated quorum re-balancing (e.g., Paxos / Raft consensus). | RAID array rebuilding (high stress on surviving mechanical drives). | **Lease-expiry job recovery + automatic photo replica download failover.** | **Verified** |

---

## 7. System Requirements

### 7.1 Functional Requirements (FR)

* **FR-01: User Authentication & Session Security:** The system shall authenticate users via Argon2-hashed passwords and issue cryptographically signed JWT access tokens with a 30-minute expiration window.
* **FR-02: Device Registration & Pairing Handshake:** The system shall permit users to register a device name, generate an ephemeral 6-digit pairing code (valid for 10 minutes), and complete mutual pairing when an agent presents the code, issuing a persistent 32-byte secret token.
* **FR-03: Real-Time Heartbeat Ingestion:** Member agent daemons shall transmit periodic telemetry (every 10 seconds) containing CPU load, core count, frequency, RAM metrics, disk utilization, GPU availability, and AI runtimes.
* **FR-04: Autonomic Offline Node Detection:** The backend shall continuously evaluate node liveness, transitioning any node with no heartbeat in the preceding 30 seconds to the `offline` state.
* **FR-05: Storage Mount Discovery:** The agent daemon shall dynamically inspect all mounted disk partitions, reporting total, used, free bytes, and filesystem type to the central orchestrator.
* **FR-06: Asynchronous Inbound File Transfers:** The system shall allow users to upload files (up to 100 MB) via the dashboard targeted at specific online nodes. The agent shall poll for, download, and verify these files locally.
* **FR-07: Photo Vault Synchronization:** The agent shall scan designated image directories (`~/Pictures` and transfer folders), transmit metadata to the hub, and upload unbacked images (up to 25 MB).
* **FR-08: Redundant Media Replication:** The system shall allow users to designate replica devices for stored photos, copying files to redundant node storage buckets.
* **FR-09: Automatic Replica Download Failover:** If a photo's primary host node is offline or the primary file is missing, the backend shall automatically locate an active replica, stream the media, and attach failover metadata headers.
* **FR-10: Heterogeneous Compute Task Dispatching:** The orchestrator shall accept compute job requests (single or batch up to 100), validate them against a strict whitelist of 11 job types, and match them to target nodes manually or via an automated greedy load-balancing scheduler.
* **FR-11: Optimistic Lease-Based Job Claiming:** Agents shall poll for queued compute tasks, claim them atomically under a 2-minute renewable lease, execute them in an isolated environment, and report status, results, and timing metrics.
* **FR-12: Crashed Job Re-Queue Recovery:** If a compute job remains in the `running` state past its lease expiration timestamp, the background monitor shall reset its status to `queued` for re-execution.
* **FR-13: Local AI Inference Routing:** The system shall detect active Ollama instances on nodes, discover locally installed models (e.g., Llama 3, Mistral), and route user inference prompts directly to nodes housing the requested weights.

### 7.2 Non-Functional Requirements (NFR)

* **NFR-01: Performance & Latency:** API response times for authenticated telemetry and job status queries shall not exceed 100 ms under normal load.
* **NFR-02: Reliability & Fault Tolerance:** Node dropouts shall never cause orchestrator crashes or permanent compute deadlocks. The system must self-heal within one monitoring cycle (30 seconds).
* **NFR-03: Scalability:** The control plane architecture shall support vertical scaling and horizontal scaling behind an ASGI reverse proxy (Nginx / Uvicorn workers) with stateless JWT authentication.
* **NFR-04: Security & Zero-Trust Architecture:** Raw device authentication tokens shall never be persisted in plaintext. Passwords must use memory-hard hashing (Argon2). File paths must be sanitised to prevent directory traversal.
* **NFR-05: Maintainability & Modularity:** Backend services must follow domain-driven module separation (Users, Devices, Compute, Storage, Transfers). Agent logic must decouple OS probes from network transport.
* **NFR-06: Usability:** The operations dashboard must provide immediate visual feedback (status badges, animated spinners, toast notifications, responsive SVG network diagrams) requiring zero command-line interaction from the end user.
* **NFR-07: Compatibility:** The client agent must operate on Python 3.8+ across Windows 10/11, Ubuntu 20.04+, and macOS 12+ without requiring root or administrative privileges.

### 7.3 Hardware Requirements

| Parameter | Central Orchestrator (Backend Hub) | Client Mesh Node (Agent) | User Browser (Console) |
| :--- | :--- | :--- | :--- |
| **Processor (CPU)** | Minimum: 2 Cores (x86_64 or ARM64)<br>Recommended: 4 Cores | Minimum: 1 Core (1.0 GHz)<br>Recommended: 4+ Cores (for compute jobs) | Any modern dual-core CPU |
| **Random Access Memory (RAM)** | Minimum: 2 GB<br>Recommended: 4 GB+ | Minimum: 512 MB available<br>Recommended: 8 GB+ (for AI inference) | Minimum: 2 GB<br>Recommended: 4 GB+ |
| **Persistent Storage** | Minimum: 20 GB SSD (Database & File Staging)<br>Recommended: 100 GB+ NVMe | Minimum: 10 GB free space for local staging & transfers | 500 MB browser cache |
| **Network Interface** | 100 Mbps Ethernet / Low-latency broadband | 802.11n Wi-Fi or 100 Mbps Ethernet | Standard Internet / LAN connection |
| **Optional Accelerators** | None required | Dedicated NVIDIA GPU (CUDA-compatible) or NPU for AI acceleration | WebGL-capable display card |

### 7.4 Software Requirements

* **Operating Systems (Backend):** Linux (Ubuntu 22.04 LTS / Debian 12 / Alpine Container), macOS 13+, or Windows 11 with WSL2.
* **Operating Systems (Agent):** Windows 10/11, macOS Monterey+, Ubuntu 20.04+, Debian 11+, Raspberry Pi OS (64-bit).
* **Runtimes & Compilers:** Python >= 3.13 (Backend), Python >= 3.8 (Agent), Node.js >= 20.x, npm >= 10.x.
* **Databases & Cache:** PostgreSQL 17.x, Redis 8.x.
* **Containerization:** Docker Engine >= 26.x, Docker Compose >= 2.27.x.
* **Web Client:** Any evergreen browser (Google Chrome >= 120, Mozilla Firefox >= 120, Apple Safari >= 17).

---

## 8. Technology Stack

### Detailed Technology Inventory

```
+---------------------------------------------------------------------------------------+
|                                    HOMEMESH PLATFORM                                  |
+---------------------------------------------------------------------------------------+
| [FRONTEND]                                                                            |
| React 19.2.8 | Vite 8.2.0 | TypeScript 6.0.2 | Tailwind CSS 4.3.3 | Recharts 3.10.1   |
| React Router DOM 7.18.2 | Lucide React 1.48.0 | Axios 1.19.0                          |
+---------------------------------------------------------------------------------------+
| [BACKEND REST API]                                                                    |
| Python 3.13 | FastAPI 0.141.1 | Uvicorn 0.52.1 | Pydantic v2 (2.13.4) | Structlog 26.1 |
| SQLAlchemy 2.0.51 (ORM) | Psycopg 3.3.4 (Binary Driver) | Alembic 1.19.0 (Migrations) |
| Argon2-cffi 25.1.0 (Password Hashing) | PyJWT 2.13.0 (HS256) | Redis 8.1.0 Client     |
+---------------------------------------------------------------------------------------+
| [CLIENT AGENT DAEMON]                                                                 |
| Python >= 3.8 | AsyncIO | HTTPX 0.28.1 (Async HTTP/REST) | Psutil 7.2.2 (Hardware OS) |
| Pynvml (NVIDIA NVML) | Subprocess (WMIC / nvidia-smi) | Pillow (PIL Image Engine)      |
| Ollama REST API Client (Local LLMs) | Dotenv (Config Ingestion)                       |
+---------------------------------------------------------------------------------------+
| [INFRASTRUCTURE & PERSISTENCE]                                                        |
| Docker & Docker Compose | PostgreSQL 17 Container | Redis 8 Container                 |
+---------------------------------------------------------------------------------------+
```

### Technology Matrix & Architectural Justification

| Technology | Layer | Purpose in HomeMesh | Architectural Rationale & Why Chosen | Implementation Status |
| :--- | :--- | :--- | :--- | :--- |
| **FastAPI** | Backend | Core RESTful Web Framework | Native Python async/await support, automatic OpenAPI/Swagger documentation, and high-performance ASGI throughput matching Node.js/Go. | **Implemented** |
| **SQLAlchemy 2.0** | Backend | Object-Relational Mapping (ORM) | Declarative typed mappings (`Mapped`, `mapped_column`), safe SQL query compilation, and connection pool management. | **Implemented** |
| **PostgreSQL 17** | Backend | Primary Relational Persistence | ACID guarantees, native UUID primary key generation, robust foreign key cascades, and high-concurrency relational stability. | **Implemented** |
| **Redis 8** | Backend | Cache & Future Pub/Sub | High-speed memory store for session state, fast heartbeat key invalidation, and async event distribution. | **Implemented** (Dockerized) |
| **Argon2-cffi** | Backend | Cryptographic Password Hashing | Winner of the Password Hashing Competition (PHC); memory-hard algorithm providing superior resilience against GPU/ASIC brute-force attacks compared to legacy bcrypt. | **Implemented** |
| **PyJWT** | Backend | Stateless Authentication | Cryptographic signing (HMAC-SHA256) of user identity tokens, allowing horizontally scaled stateless validation without constant DB lookups. | **Implemented** |
| **React 19** | Frontend | User Interface Library | Declarative component model, optimized DOM rendering, seamless state propagation, and compatibility with modern CSS toolchains. | **Implemented** |
| **Vite 8** | Frontend | Build Tool & Dev Server | Instant Hot Module Replacement (HMR) via native ES modules, rapid production bundling using Rollup. | **Implemented** |
| **Tailwind CSS 4** | Frontend | Modern Utility-First Styling | High-performance CSS compilation, responsive dark-mode styling, glassmorphism cards, and zero runtime CSS overhead. | **Implemented** |
| **Recharts** | Frontend | Telemetry Data Visualization | Composable SVG-based charting engine integrated into React lifecycle for live 5/30/60-minute hardware metric streams. | **Implemented** |
| **HTTPX** | Agent | Asynchronous HTTP Transport | Non-blocking HTTP/1.1 and HTTP/2 client for Python AsyncIO, supporting multipart file streaming and timeouts. | **Implemented** |
| **Psutil** | Agent | Hardware & OS Instrumentation | Cross-platform Python library extracting live kernel metrics: CPU frequency, thread counts, RAM bytes, partition mounts, and uptime. | **Implemented** |
| **Pynvml / WMIC** | Agent | Hardware Accelerator Discovery | Direct interface to NVIDIA Management Library for CUDA cores and VRAM telemetry; Windows WMIC fallback for integrated GPUs. | **Implemented** |
| **Ollama** | Agent / Compute | Local LLM Neural Execution | Local containerized inference server exposing REST endpoints for open-weight models (Llama 3, Mistral, CodeLlama). | **Implemented** |
| **Alembic** | Backend | Database Schema Migrations | Version-controlled database schema evolution, enabling automated migration rollbacks and team synchronization. | **Implemented** |
| **Docker Compose** | Infra | Containerized Service Orchestration | One-command bootstrap (`docker compose up -d`) provisioning isolated, health-checked PostgreSQL 17 and Redis 8 instances. | **Implemented** |

---

## 9. System Architecture of the Proposed System

### Architectural Overview
HomeMesh adheres to a **Decoupled Control-Plane and Distributed Data-Worker Architecture**. The Central Hub acts as the authoritative coordinator for identity, device presence, file metadata, and compute job dispatching. Member devices never accept incoming connections directly from untrusted networks; instead, they maintain an active, secure outbound session with the Hub via periodic asynchronous polling and heartbeat telemetry.

### Architectural Diagram (Mermaid)

```mermaid
graph TB
    subgraph Client_Layer ["Client & Administration Layer"]
        UI["React 19 Dashboard (Vite + Tailwind)"]
        BrowserStorage["Local Storage (JWT Access Token)"]
        UI <--> BrowserStorage
    end

    subgraph Hub_Control_Plane ["HomeMesh Central Hub (FastAPI Orchestrator)"]
        Router["FastAPI Application Router"]
        AuthMiddleware["JWT & Device Token Auth Engine"]
        
        subgraph Services ["Core Business Logic Services"]
            DeviceSvc["Device & Pairing Service"]
            ComputeSvc["Greedy Compute Scheduler"]
            StorageSvc["Storage & Replica Router"]
            TransferSvc["Transfer Staging Router"]
            OfflineMon["Background Liveness & Lease Monitor"]
        end
        
        subgraph Storage_Layer ["Persistence & Staging Layer"]
            PG[(PostgreSQL 17 Database)]
            RedisCache[(Redis 8 Cache / PubSub)]
            DiskPhotos["Storage Root: /photos/{device_id}"]
            DiskReplicas["Storage Root: /photos/replicas/{device_id}"]
            DiskTransfers["Storage Root: /transfers/{uuid}"]
        end
    end

    subgraph Agent_Layer ["Distributed Mesh Agent Nodes (Python AsyncIO)"]
        subgraph Node_1 ["Node 1: Desktop Workstation (Windows / Linux)"]
            A1_Core["Agent Daemon (main.py)"]
            A1_HB["Heartbeat & Sensor Loop (psutil)"]
            A1_GPU["GPU & NVML Detector"]
            A1_AI["Ollama AI Runtime (Llama3)"]
            A1_Exec["Sandboxed Compute Executor"]
            A1_Trans["Transfer & Photo Sync Worker"]
        end

        subgraph Node_2 ["Node 2: Consumer Laptop (macOS / Windows)"]
            A2_Core["Agent Daemon"]
            A2_HB["Heartbeat Worker"]
            A2_Photo["Photo Scanner (~/Pictures)"]
            A2_Exec["CPU Benchmark & Hash Worker"]
        end

        subgraph Node_3 ["Node 3: Edge SBC (Raspberry Pi / Linux NAS)"]
            A3_Core["Agent Daemon"]
            A3_HB["Heartbeat Worker"]
            A3_Store["Persistent Mass Storage Mounts"]
        end
    end

    %% Communications
    UI -- "HTTPS / REST (JWT Auth)" --> Router
    Router --> AuthMiddleware
    AuthMiddleware --> Services
    
    Services --> PG
    Services --> RedisCache
    StorageSvc --> DiskPhotos
    StorageSvc --> DiskReplicas
    TransferSvc --> DiskTransfers

    A1_Core -- "Outbound HTTPS (Bearer Token Hash)" --> Router
    A2_Core -- "Outbound HTTPS (Bearer Token Hash)" --> Router
    A3_Core -- "Outbound HTTPS (Bearer Token Hash)" --> Router

    A1_Core --> A1_HB
    A1_Core --> A1_GPU
    A1_Core --> A1_AI
    A1_Core --> A1_Exec
    A1_Core --> A1_Trans

    A2_Core --> A2_HB
    A2_Core --> A2_Photo
    A2_Core --> A2_Exec

    A3_Core --> A3_HB
    A3_Core --> A3_Store
```

### Detailed Component Explanations

1. **Operations Dashboard (Frontend):**
   * Manages user interactions, rendering real-time topological mesh graphs using SVG math.
   * Visualizes resource telemetry (CPU, RAM, Disk) over configurable historical windows (5, 30, and 60 minutes) powered by Recharts.
   * Dispatches ad-hoc or batch compute jobs, uploads direct transfer files, and allows users to browse photos and establish multi-device replica protection.
2. **Central Hub Router & Security Middleware:**
   * Validates incoming requests. Enforces JWT user authentication for UI requests via `HTTPBearer`.
   * Enforces device token authentication for agent requests by hashing incoming Bearer tokens with SHA-256 and querying `devices.device_token_hash`.
3. **Greedy Compute Scheduler (`compute_service.py`):**
   * Evaluates the active compute pool. Filters out offline or compute-disabled nodes.
   * Applies hardware constraints: checks if a task requires a dedicated GPU (`gpu_available == True`), an AI runtime (`ai_runtime == "ollama"`), or specific LLM weights.
   * Resolves ties by selecting the device exhibiting the lowest instantaneous CPU load percentage.
4. **Storage & Replica Router (`photo_router.py` & `router.py`):**
   * Ingests synchronized image metadata from agents.
   * Manages physical upload staging using unique UUID file naming to prevent collisions.
   * Coordinates replica creation across distinct storage devices.
   * Executes dynamic replica failover during file downloads if the primary node or file is missing.
5. **Background Liveness & Lease Monitor (`background.py`):**
   * Runs continuously every 30 seconds via an AsyncIO background task.
   * Executes `mark_stale_devices_offline`: checks if `now - last_seen > 30 seconds`.
   * Recovers crashed jobs: identifies compute tasks in `running` status whose `lease_expires_at` timestamp is in the past, resetting them to `queued`.
6. **Client Agent Daemon (`agent/app/main.py`):**
   * Executes four asynchronous, non-interfering loops via `asyncio.gather`.
   * Never opens an incoming TCP port; completely safe from external inbound port scans.
   * Probes hardware via `psutil`, `pynvml`, `nvidia-smi`, and Windows `WMIC`.
   * Interacts with local AI engines via HTTP calls to `http://localhost:11434`.

### Complete Request Lifecycle (Step-by-Step)

#### Scenario A: Compute Job Execution Lifecycle (User to Agent and Back)
1. **User Action:** The user selects "Prime Sieve (CPU Benchmark)" with $N = 500,000$ on the Compute page and clicks **Dispatch Job** (Auto-Schedule selected).
2. **Dispatch Request:** The React client issues an authenticated `POST /api/v1/compute/jobs` with payload `{"job_type": "prime_count", "payload": {"n": 500000}}`.
3. **Authentication & Validation:** The FastAPI backend decodes the user's JWT, verifies active status, and validates that `prime_count` exists in `ALLOWED_JOB_TYPES`.
4. **Scheduler Evaluation:** `compute_service.find_best_device()` queries all online, compute-enabled devices belonging to the user. It extracts the latest heartbeat for each, sorts them by `cpu_percent`, and assigns the job to the node with the lowest CPU load.
5. **Persistence:** The job is created in PostgreSQL with status `queued` and assigned `target_device_id`.
6. **Agent Polling:** The target agent's `compute_worker_loop` fires (polls every 5s) via `GET /api/v1/compute/jobs/pending`.
7. **Job Claim & Lease Lock:** The agent detects the job and calls `POST /api/v1/compute/jobs/{job_id}/claim`. The backend verifies the device token, updates the status to `running`, sets `started_at = now`, records `execution_device_id`, and sets `lease_expires_at = now + 2 minutes`.
8. **Sandboxed Execution:** The agent dispatches the job to `compute_executor.execute_compute_job()`. For `prime_count`, it executes an optimized bytearray Sieve of Eratosthenes algorithm, computing prime counts and execution duration in milliseconds.
9. **Result Reporting:** The agent posts results via `POST /api/v1/compute/jobs/{job_id}/complete` with payload `{"status": "completed", "result": {"n": 500000, "prime_count": 41538, "elapsed_ms": 32.4}}`.
10. **State Finalization:** The backend updates the database: status becomes `completed`, `completed_at` is stamped, and `lease_expires_at` is cleared.
11. **UI Refresh:** The user's dashboard polls `/api/v1/compute/jobs` and displays a green "Completed" badge, elapsed time, and structured JSON output.

---

## 10. Entity-Relationship (ER) Diagram & Data Model

### Relational Schema Design
HomeMesh utilizes a relational schema in PostgreSQL 17 managed via SQLAlchemy 2.0 declarative models and Alembic migrations. All primary keys are universally unique identifiers (UUIDv4) generated at insertion, preventing ID enumeration attacks.

### Mermaid ER Diagram

```mermaid
erDiagram
    USERS ||--o{ DEVICES : owns
    USERS ||--o{ TRANSFERS : initiates
    USERS ||--o{ COMPUTE_JOBS : dispatches
    DEVICES ||--o{ HEARTBEATS : reports
    DEVICES ||--o{ DEVICE_STORAGE : mounts
    DEVICES ||--o{ DEVICE_PHOTOS : discovers
    DEVICES ||--o{ TRANSFERS : receives
    DEVICES ||--o{ COMPUTE_JOBS : targeted_by
    DEVICES ||--o{ COMPUTE_JOBS : executed_by
    DEVICES ||--o{ PHOTO_REPLICAS : hosts
    DEVICE_PHOTOS ||--o{ PHOTO_REPLICAS : replicated_as

    USERS {
        uuid id PK
        string email UK
        string password_hash
        boolean is_active
        datetime created_at
        datetime updated_at
    }

    DEVICES {
        uuid id PK
        uuid owner_id FK
        string name
        string hostname
        string os
        string agent_version
        string status
        datetime last_seen
        string pairing_code UK
        datetime pairing_expires_at
        string device_token_hash
        boolean compute_enabled
        boolean server_enabled
        datetime created_at
        datetime updated_at
    }

    HEARTBEATS {
        uuid id PK
        uuid device_id FK
        float cpu_percent
        integer cpu_cores
        integer cpu_threads
        float cpu_frequency_mhz
        float memory_percent
        bigint memory_used
        bigint memory_total
        float disk_percent
        bigint disk_used
        bigint disk_total
        bigint uptime_seconds
        boolean gpu_available
        string gpu_name
        integer gpu_memory_mb
        string ai_runtime
        text ai_models
        datetime created_at
    }

    DEVICE_STORAGE {
        uuid id PK
        uuid device_id FK
        string mount_point
        string filesystem
        bigint total_bytes
        bigint used_bytes
        bigint free_bytes
        float usage_percent
        datetime updated_at
    }

    DEVICE_PHOTOS {
        uuid id PK
        uuid device_id FK
        string file_name
        text file_path
        text storage_path
        bigint file_size
        string mime_type
        datetime modified_at
        datetime created_at
    }

    PHOTO_REPLICAS {
        uuid id PK
        uuid photo_id FK
        uuid device_id FK
        text storage_path
        string status
        datetime created_at
    }

    TRANSFERS {
        uuid id PK
        uuid owner_id FK
        uuid target_device_id FK
        string file_name
        text file_path
        bigint file_size
        string mime_type
        string status
        text error_message
        datetime created_at
        datetime started_at
        datetime completed_at
    }

    COMPUTE_JOBS {
        uuid id PK
        uuid owner_id FK
        uuid target_device_id FK
        uuid execution_device_id FK
        string job_type
        text payload
        string status
        text result
        text error_message
        datetime created_at
        datetime started_at
        datetime completed_at
        datetime lease_expires_at
    }
```

### Detailed Entity Dictionary

1. **`users`:** Stores system tenant credentials. `email` is uniquely indexed; `password_hash` stores the output of Argon2-cffi.
2. **`devices`:** Represents member nodes in the mesh. `owner_id` maps to the owning user. `device_token_hash` stores the SHA-256 digest of the secret agent token. `status` is an enum-like string (`"pending"`, `"online"`, `"offline"`). `pairing_code` holds the ephemeral 6-digit numeric string until claimed.
3. **`heartbeats`:** Time-series telemetry log. Records granular snapshots of CPU, RAM, Disk, GPU, and AI model inventory. `device_id` cascades on device deletion.
4. **`device_storage`:** Represents physical disk partitions (e.g., `C:\`, `/`, `/mnt/storage`). Periodically replaced by agents to reflect live capacity.
5. **`device_photos`:** Tracks user photos cataloged by the agent's photo scanner. `storage_path` tracks the local backend disk location once uploaded; if null, the photo is indexed on the agent but not yet mirrored to the hub.
6. **`photo_replicas`:** Tracks redundant copies of photos. Maps a `photo_id` to a secondary `device_id`. If the primary device fails, the system serves the replica at `storage_path`.
7. **`transfers`:** Coordinates direct file dispatch from the web console to a physical node. Records lifecycle transitions: `pending` $\rightarrow$ `transferring` $\rightarrow$ `completed` / `failed`.
8. **`compute_jobs`:** Orchestrates distributed computation. Contains `target_device_id` (pre-assigned or scheduler-selected) and `execution_device_id` (actual node that claimed the work). Includes `lease_expires_at` for crashed job detection.

---

## 11. Data Flow Diagrams (DFD)

### DFD Level 0: System Context Diagram

```mermaid
graph LR
    User["End User / Administrator"]
    NodeAgent["HomeMesh Client Node Agent"]
    System(("HomeMesh Distributed Platform"))

    User -- "1. Credentials / JWT Auth" --> System
    User -- "2. Device Pairing Request" --> System
    User -- "3. File Uploads & Transfer Requests" --> System
    User -- "4. Compute Job Dispatching" --> System
    System -- "5. Visual Telemetry, Photo Gallery & Results" --> User

    NodeAgent -- "A. 6-Digit Pairing Code Exchange" --> System
    NodeAgent -- "B. Periodic Telemetry (Heartbeats every 10s)" --> System
    NodeAgent -- "C. Photo Metadata & Image Payloads" --> System
    NodeAgent -- "D. Compute Job Poll & Execution Results" --> System
    System -- "E. Device Bearer Token" --> NodeAgent
    System -- "F. Inbound Transfer Streams & Compute Payloads" --> NodeAgent
```

### DFD Level 1: Main System Sub-Processes

```mermaid
graph TB
    subgraph Entities
        U[User Web Browser]
        A[Client Agent Daemon]
    end

    subgraph Processes
        P1["1.0 User & Device Authentication"]
        P2["2.0 Health & Telemetry Processing"]
        P3["3.0 Storage & Photo Management"]
        P4["4.0 Direct File Transfer Staging"]
        P5["5.0 Compute Job Scheduling & Dispatch"]
        P6["6.0 Offline & Lease Recovery Monitor"]
    end

    subgraph Stores
        D1[("Users Store")]
        D2[("Devices Store")]
        D3[("Heartbeats Log")]
        D4[("Photos & Replicas Store")]
        D5[("Transfers Store")]
        D6[("Compute Jobs Queue")]
        FS[("Physical File Storage")]
    end

    U -- "Login Credentials" --> P1
    P1 -- "Read/Verify" --> D1
    P1 -- "Issue JWT" --> U

    U -- "Create Device" --> P1
    P1 -- "Store Pending Code" --> D2
    A -- "Submit 6-Digit Code" --> P1
    P1 -- "Verify Code & Store Token Hash" --> D2
    P1 -- "Return Secret Token" --> A

    A -- "Heartbeat (CPU/RAM/GPU/AI)" --> P2
    P2 -- "Insert Record" --> D3
    P2 -- "Update last_seen & status" --> D2

    A -- "Sync Photo Metadata & Uploads" --> P3
    P3 -- "Persist Metadata" --> D4
    P3 -- "Write Binary Image" --> FS
    U -- "Request Download" --> P3
    P3 -- "Read Primary / Failover Replica" --> FS

    U -- "Upload Transfer File" --> P4
    P4 -- "Create Record" --> D5
    P4 -- "Stage File to Disk" --> FS
    A -- "Poll Pending Transfers" --> P4
    P4 -- "Stream File to Agent" --> A

    U -- "Submit Compute Job" --> P5
    P5 -- "Query Available Nodes" --> D2
    P5 -- "Query Vitals" --> D3
    P5 -- "Queue Job" --> D6
    A -- "Claim Queued Job" --> P5
    P5 -- "Set Lease Lock" --> D6
    A -- "Submit Job Results" --> P5
    P5 -- "Finalize Record" --> D6

    P6 -- "Check Staleness (>30s)" --> D2
    P6 -- "Reclaim Expired Leased Jobs" --> D6
```

### DFD Level 2: Detailed Distributed Compute & AI Inference Flow

```mermaid
graph TB
    subgraph User_Action
        U[User Interface]
    end

    subgraph Orchestrator_Flow
        Validate["5.1 Whitelist Validation (ALLOWED_JOB_TYPES)"]
        TargetCheck{"Target Device Specified?"}
        FilterNodes["5.2 Filter: status=='online' & compute_enabled==True"]
        ReqCheck{"Requires GPU or AI?"}
        FilterGPU["5.3 Filter by latest Heartbeat.gpu_available"]
        FilterAI["5.4 Match Heartbeat.ai_models"]
        SortCPU["5.5 Sort remaining candidates by lowest cpu_percent"]
        CreateJob["5.6 Insert ComputeJob (status='queued')"]
    end

    subgraph Agent_Worker_Flow
        PollJobs["5.7 Agent GET /jobs/pending"]
        ClaimJob["5.8 Agent POST /jobs/{id}/claim (Lease = now + 2m)"]
        IsAI{"Job Type == 'ai_inference'?"}
        RunOllama["5.9 Call Ollama API (http://localhost:11434/api/generate)"]
        RunSandbox["5.10 Execute in Isolated Subprocess (script.py)"]
        ReportComplete["5.11 Agent POST /jobs/{id}/complete"]
    end

    U -- "Job Request" --> Validate
    Validate --> TargetCheck
    TargetCheck -- "Yes" --> CreateJob
    TargetCheck -- "No (Auto-Schedule)" --> FilterNodes
    FilterNodes --> ReqCheck
    ReqCheck -- "GPU Needed" --> FilterGPU
    ReqCheck -- "AI Needed" --> FilterAI
    ReqCheck -- "Standard CPU" --> SortCPU
    FilterGPU --> SortCPU
    FilterAI --> SortCPU
    SortCPU --> CreateJob

    CreateJob --> PollJobs
    PollJobs --> ClaimJob
    ClaimJob --> IsAI
    IsAI -- "Yes" --> RunOllama
    IsAI -- "No" --> RunSandbox
    RunOllama --> ReportComplete
    RunSandbox --> ReportComplete
```

---

## 12. System Flowchart

### Master System Execution Flowchart

```mermaid
flowchart TD
    Start([System Initialization]) --> DBCheck{PostgreSQL & Redis Online?}
    DBCheck -- No --> Abort([Log Fatal Error & Exit])
    DBCheck -- Yes --> InitFastAPI[Initialize FastAPI Hub]
    InitFastAPI --> StartLifespan[Run Lifespan: Start Background offline_monitor]
    
    subgraph Background_Monitoring_Loop
        BM1[Wake up every 30s] --> BM2[Query devices: status=='online' & last_seen < now - 30s]
        BM2 --> BM3[Mark stale devices as 'offline']
        BM3 --> BM4[Query compute_jobs: status=='running' & lease_expires_at < now]
        BM4 --> BM5[Reset stale jobs to status='queued', clear execution_device]
        BM5 --> BM1
    end

    InitFastAPI --> AgentConnect[Agent Boots up on Node]
    AgentConnect --> CheckCreds{DEVICE_ID & TOKEN in .env?}
    CheckCreds -- No --> RunPairing[Prompt User for 6-Digit Code]
    RunPairing --> SubmitPair[POST /api/v1/devices/pair]
    SubmitPair --> VerifyCode{Code Valid & Not Expired?}
    VerifyCode -- No --> ShowPairError[Display Error & Retry] --> RunPairing
    VerifyCode -- Yes --> SaveToken[Save ID & Secret Token to .env] --> StartLoops
    CheckCreds -- Yes --> StartLoops[Start 4 AsyncIO Worker Loops]

    subgraph Agent_Concurrent_Loops
        L1[Loop 1: Heartbeat every 10s]
        L2[Loop 2: Photo Sync every 10s]
        L3[Loop 3: Transfer Pull every 5s]
        L4[Loop 4: Compute Claim every 5s]
    end

    StartLoops --> L1
    StartLoops --> L2
    StartLoops --> L3
    StartLoops --> L4
```

### Detailed Feature Flowchart: Automatic Photo Replica Failover

```mermaid
flowchart TD
    ReqStart([User clicks Download Photo]) --> APIReq[GET /api/v1/photos/{photo_id}/download]
    APIReq --> AuthCheck{JWT Valid & User Owns Photo?}
    AuthCheck -- No --> Ret404[Return 404 / 401 Unauthorized]
    AuthCheck -- Yes --> CheckPrimary{Primary storage_path on Disk?}
    
    CheckPrimary -- "Yes (File Exists)" --> StreamPrimary[Stream FileResponse from Primary Location]
    CheckPrimary -- "No / Unreachable" --> QueryReplicas[Query photo_replicas: photo_id & status=='available']
    
    QueryReplicas --> ReplicaFound{Any Replicas Exist?}
    ReplicaFound -- No --> RetMissing[Return 404: Primary and all replicas unavailable]
    ReplicaFound -- Yes --> IterateReplicas[Iterate Through Available Replicas]
    
    IterateReplicas --> CheckReplicaFile{Replica File on Disk?}
    CheckReplicaFile -- "Yes" --> SetHeaders[Attach Headers: X-HomeMesh-Source: replica]
    SetHeaders --> StreamReplica[Stream FileResponse from Replica Storage]
    CheckReplicaFile -- "No" --> NextReplica{More Replicas?}
    NextReplica -- Yes --> IterateReplicas
    NextReplica -- No --> RetMissing
```

---

## 13. Use Case Diagrams & Specifications

### UML Use Case Diagram

```mermaid
graph LR
    User((Registered User))
    AgentActor((Node Agent Daemon))
    SystemAdmin((System Evaluator / Admin))

    subgraph HomeMesh_Platform_Boundary ["HomeMesh System Boundary"]
        UC01[UC-01: User Registration & JWT Login]
        UC02[UC-02: Device Onboarding & 6-Digit Pairing]
        UC03[UC-03: Real-Time Hardware Telemetry Monitoring]
        UC04[UC-04: Direct Web-to-Device File Transfer]
        UC05[UC-05: Distributed Media Sync & Replica Protection]
        UC06[UC-06: Replica Failover File Download]
        UC07[UC-07: Load-Balanced Compute Job Dispatching]
        UC08[UC-08: Sandboxed Script & AI Inference Execution]
        UC09[UC-09: Autonomic Node Dropout & Job Recovery]
    end

    User --> UC01
    User --> UC02
    User --> UC03
    User --> UC04
    User --> UC05
    User --> UC06
    User --> UC07

    AgentActor --> UC02
    AgentActor --> UC03
    AgentActor --> UC04
    AgentActor --> UC05
    AgentActor --> UC08

    SystemAdmin --> UC03
    SystemAdmin --> UC07
    SystemAdmin --> UC09
```

### Formal Use Case Specifications

#### Use Case UC-02: Device Onboarding and Pairing Handshake
* **Primary Actor:** Registered User & Node Agent Daemon
* **Preconditions:** User is logged into the web dashboard; agent is installed on the target machine but unconfigured.
* **Main Flow:**
  1. User navigates to Dashboard and clicks **Add Device**.
  2. User inputs a friendly device name (e.g., `"Living-Room-Workstation"`) and clicks **Generate Pairing Code**.
  3. Orchestrator creates a `Device` record with status `pending`, generates a 6-digit numeric string (e.g., `482910`), sets expiration to $+10$ minutes, and displays it in the UI.
  4. User starts the agent daemon on the target machine (`python -m app.main`).
  5. Agent prompts: `"Enter HomeMesh pairing code:"`. User types `482910`.
  6. Agent extracts local hostname (`platform.node()`), OS platform string, and agent version, issuing `POST /api/v1/devices/pair`.
  7. Backend matches the code, verifies timestamp, generates a 32-byte secret token, computes its SHA-256 hash, stores the hash in the DB, clears the pairing code, and returns the raw token to the agent.
  8. Agent stores `HOMEMESH_DEVICE_ID` and `HOMEMESH_DEVICE_TOKEN` into its local `.env` file and begins its operational worker loops.
* **Alternative Flow:** Pairing code is expired or invalid. Backend returns `400 Bad Request ("Invalid pairing code" or "Pairing code has expired")`. Agent prompts user to re-enter.
* **Postconditions:** Node is paired; status transitions to `offline` until the first heartbeat arrives (within 10s), moving it to `online`.

#### Use Case UC-06: Photo Download with Automatic Replica Failover
* **Primary Actor:** Registered User
* **Preconditions:** User has uploaded photos; at least one photo has been "protected" by assigning a replica copy to another device.
* **Main Flow:**
  1. User clicks **Download** on a photo in the Photos gallery.
  2. Browser issues `GET /api/v1/photos/{photo_id}/download` with Bearer JWT.
  3. Hub locates photo record and evaluates primary `storage_path`.
  4. Primary file path is missing (simulating disk failure or primary device offline).
  5. Hub queries `photo_replicas` for `photo_id` where `status == 'available'`.
  6. Hub finds replica pointing to secondary device storage, verifies the file exists on disk, sets HTTP header `X-HomeMesh-Source: replica`, and streams the file.
  7. User receives the complete image file seamlessly without client-side error.
* **Postconditions:** File delivered successfully; zero user-facing downtime despite primary failure.

#### Use Case UC-07: Load-Balanced Compute Task Scheduling
* **Primary Actor:** Registered User
* **Preconditions:** At least two mesh devices are paired and reporting online status.
* **Main Flow:**
  1. User navigates to the Compute console, selects a task (e.g., `"Prime Sieve"`), sets parameters, leaves Target Device as `"Auto-Schedule"`, and clicks **Dispatch Job**.
  2. Backend scheduler queries all online compute-enabled nodes belonging to the user.
  3. Scheduler inspects the latest heartbeat for each candidate, evaluates constraints, and identifies the machine with the lowest CPU load.
  4. Backend assigns `target_device_id`, writes job to DB in `queued` status.
  5. Target device agent claims job, executes the algorithm, and posts output.
  6. User dashboard displays completed results and execution time.
* **Postconditions:** Computation executed on the optimal node without manual server allocation.

---

## 14. Algorithms and Techniques Implemented

### 1. Greedy Resource-Constrained Compute Scheduling Algorithm

* **Name:** Multi-Attribute Greedy Least-Loaded Scheduler (`find_best_device`)
* **Purpose:** Selects the optimal hardware node from an intermittently connected cluster to execute computational tasks without overloading active machines.
* **Problem Solved:** Prevents resource contention and guarantees hardware accelerator matching (GPU/LLM runtimes) in a heterogeneous mesh.
* **Input:** `db: Session`, `owner_id: UUID`, `require_gpu: bool`, `require_ai: bool`, `minimum_memory_mb: int | None`.
* **Processing Steps:**
  1. Query all devices where `owner_id == owner_id`, `status == "online"`, and `compute_enabled == True`.
  2. Return `None` if candidate set is empty.
  3. For each candidate device, retrieve its single most recent `Heartbeat` record ordered by `created_at DESC`.
  4. Apply hard boolean filters:
     * If `require_gpu == True`, discard candidate if `heartbeat.gpu_available != True`.
     * If `require_ai == True`, discard candidate if `heartbeat.ai_runtime` is null/empty.
     * If `minimum_memory_mb` is specified, discard if available RAM is insufficient.
  5. Extract instantaneous `cpu_percent` (defaulting to 100.0 if unrecorded).
  6. Sort surviving candidates in ascending order of CPU utilization: $\text{candidates.sort(key} = \lambda x: x[1])$.
  7. Select and return candidate at index 0.
* **Pseudocode:**
```python
function find_best_device(db, owner_id, require_gpu, require_ai, min_mem):
    devices = SELECT * FROM devices 
              WHERE owner_id == owner_id AND status == 'online' AND compute_enabled == True
    if devices is empty: return NULL
    
    candidates = []
    for device in devices:
        hb = SELECT * FROM heartbeats WHERE device_id == device.id ORDER BY created_at DESC LIMIT 1
        if require_gpu and (hb is NULL or not hb.gpu_available): continue
        if require_ai and (hb is NULL or not hb.ai_runtime): continue
        if min_mem and hb.memory_total / (1024*1024) < min_mem: continue
        
        cpu_load = hb.cpu_percent if hb and hb.cpu_percent is not None else 100.0
        candidates.append((device, cpu_load))
        
    if candidates is empty: return NULL
    sort candidates by cpu_load ASCENDING
    return candidates[0].device
```
* **Time Complexity:** $\mathcal{O}(D \log D)$ where $D$ is the number of online devices owned by the user (bounded in consumer settings, typically $D \le 20$, yielding execution times $< 2\text{ ms}$).
* **Space Complexity:** $\mathcal{O}(D)$ auxiliary list storage.
* **Location in Project:** [backend/app/modules/devices/compute_service.py](file:///c:/Users/spmad/OneDrive/Desktop/HomeMesh/backend/app/modules/devices/compute_service.py#L38-L112).

---

### 2. Sieve of Eratosthenes CPU Benchmarking Algorithm

* **Name:** Memory-Optimized Bytearray Sieve (`_execute_prime_count`)
* **Purpose:** Provides a consistent, deterministic CPU stress and compute benchmarking workload across heterogeneous architectures.
* **Problem Solved:** Accurately evaluates raw single-thread integer compute throughput across varied x86 and ARM processors.
* **Input:** JSON payload containing integer $N$ (safety capped at $10,000,000$).
* **Processing Steps:**
  1. Initialize a contiguous `bytearray` of size $N + 1$ filled with bytes of value `1`.
  2. Explicitly mark indices 0 and 1 as `0` (non-prime).
  3. Loop index $p$ from 2 up to $\lfloor\sqrt{N}\rfloor$.
  4. If $p$ is prime, slice-assign all multiples $p \times p, p \times p + p, \dots \le N$ to `0`.
  5. Compute `sum(sieve)` and record elapsed wall-clock time in milliseconds.
* **Pseudocode:**
```python
function execute_prime_count(n):
    n = min(integer(n), 10000000)
    start = current_time()
    sieve = bytearray([1]) * (n + 1)
    sieve[0] = sieve[1] = 0
    for p from 2 to int(sqrt(n)):
        if sieve[p]:
            sieve[p*p : n+1 : p] = bytearray(len(sieve[p*p : n+1 : p]))
    count = sum(sieve)
    return {"n": n, "prime_count": count, "elapsed_ms": (current_time() - start) * 1000}
```
* **Time Complexity:** $\mathcal{O}(N \log \log N)$ operations.
* **Space Complexity:** $\mathcal{O}(N)$ bytes of memory.
* **Location in Project:** [agent/app/compute_executor.py](file:///c:/Users/spmad/OneDrive/Desktop/HomeMesh/agent/app/compute_executor.py#L59-L77).

---

### 3. Subprocess Sandboxing & Execution Isolation Technique

* **Name:** Isolated Ephemeral Subprocess Sandbox (`_execute_python_script`)
* **Purpose:** Enables execution of user-submitted Python scripts on member nodes without permitting arbitrary code execution within the host daemon process.
* **Problem Solved:** Protects the host system against global namespace contamination, memory leaks, and unauthorized environment variable harvesting.
* **Security Constraints:**
  1. No `eval()` or `exec()` inside the main agent runtime.
  2. Script size capped at 50 KB.
  3. Output streams (`stdout`, `stderr`) capped at 100 KB.
  4. Execution occurs in an OS-managed temporary directory created via `tempfile.TemporaryDirectory()`.
  5. Stripped environment variables: `PYTHONPATH` emptied, `HOME` and `TMPDIR` redirected to the sandbox folder.
  6. Strict execution timeout (default 30s, max 120s) enforced via `subprocess.TimeoutExpired`.
* **Location in Project:** [agent/app/compute_executor.py](file:///c:/Users/spmad/OneDrive/Desktop/HomeMesh/agent/app/compute_executor.py#L292-L378).

---

### 4. Lease-Based Optimistic Concurrency and Crash Recovery

* **Name:** Time-Bounded Lease Lock Recovery (`offline_monitor`)
* **Purpose:** Detects and recovers orphaned tasks when compute worker nodes crash or lose power mid-execution.
* **Problem Solved:** Prevents compute queues from permanently deadlocking on tasks marked `running` when the executing agent is dead.
* **Processing Logic:**
  1. When an agent claims a task, the orchestrator sets `status = "running"` and calculates `lease_expires_at = now + 2 minutes`.
  2. For long-running tasks, the agent periodically calls `POST /jobs/{id}/heartbeat` to extend the lease.
  3. The background monitor checks every 30 seconds for any job matching:
     $$\text{status} = \text{"running"} \quad \land \quad \text{lease\_expires\_at} < \text{current\_utc\_timestamp}$$
  4. For all matching records, the system logs the failure, resets `status = "queued"`, and clears `started_at`, `execution_device_id`, and `lease_expires_at`, allowing healthy nodes to claim the task.
* **Location in Project:** [backend/app/modules/devices/background.py](file:///c:/Users/spmad/OneDrive/Desktop/HomeMesh/backend/app/modules/devices/background.py#L30-L67).

---

## 15. Detailed Module Explanation

```
                       HOMEMESH MODULE ARCHITECTURE
┌────────────────────────────────────────────────────────────────────────┐
│                          FASTAPI APPLICATION                           │
├─────────────┬─────────────┬─────────────┬─────────────┬────────────────┤
│    Auth     │   Devices   │  Transfers  │   Photos    │    Compute     │
│  (/auth)    │ (/devices)  │(/transfers) │  (/photos)  │   (/compute)   │
└──────┬──────┴──────┬──────┴──────┬──────┴──────┬──────┴──────┬─────────┘
       │             │             │             │             │
┌──────▼─────────────▼─────────────▼─────────────▼─────────────▼─────────┐
│                    PERSISTENCE & STORAGE REPOSITORY                    │
│   SQLAlchemy 2.0 ORM | PostgreSQL 17 Tables | Local Disk Storage Roots │
└──────────────────────────────────┬─────────────────────────────────────┘
                                   │
┌──────────────────────────────────▼─────────────────────────────────────┐
│                    AGENT DAEMON CLIENT MODULES                         │
├─────────────┬─────────────┬─────────────┬─────────────┬────────────────┤
│  Heartbeat  │ Capability  │    Photo    │  Transfer   │    Compute     │
│   Worker    │  Detector   │   Scanner   │   Worker    │    Executor    │
└─────────────┴─────────────┴─────────────┴─────────────┴────────────────┘
```

### Module 1: Authentication & User Governance (`app.modules.users`)
* **Purpose:** Manages user identity, account registration, credential verification, and JWT issuance.
* **Input:** Email address, plaintext password.
* **Processing:** Validates email format; hashes password with Argon2-cffi; validates credentials against database records; issues HMAC-SHA256 JWT containing `sub: user_id` and 30-minute expiry.
* **Output:** JSON token response (`access_token`, `token_type: "bearer"`), user profile objects.
* **Database Entities:** `User`.
* **Implementation Status:** **Fully Implemented**.

### Module 2: Device Management & Presence (`app.modules.devices`)
* **Purpose:** Governs node registration, ephemeral pairing code validation, token hashing, and hardware heartbeat telemetry logging.
* **Input:** Device name (from user); pairing code, hostname, OS, agent version, hardware metrics (from agent).
* **Processing:** Generates 6-digit cryptographic PINs; creates 32-byte secret tokens; hashes tokens with SHA-256; updates node status; records time-series metrics.
* **Output:** Pairing status, device detail views, historical metric graphs.
* **Database Entities:** `Device`, `Heartbeat`, `DeviceStorage`.
* **Implementation Status:** **Fully Implemented**.

### Module 3: Direct File Transfer Staging (`app.modules.devices.transfer_router`)
* **Purpose:** Facilitates staged delivery of arbitrary user files (up to 100 MB) from the web dashboard to target physical devices.
* **Input:** Multipart form upload (`file`, `device_id`).
* **Processing:** Validates target device online status; writes incoming stream to `storage/transfers/<uuid>.<ext>`; creates transfer record in `pending` state; serves file to target agent upon request; tracks completion.
* **Output:** Transfer metadata, download streams, status confirmations.
* **Database Entities:** `Transfer`, `Device`.
* **Implementation Status:** **Fully Implemented**.

### Module 4: Photo Gallery & Multi-Node Replication (`app.modules.devices.photo_router`)
* **Purpose:** Catalogs images discovered on member devices, manages cloud uploads, establishes redundancy replicas on secondary devices, and handles failover downloads.
* **Input:** Photo metadata arrays, image file uploads, replica assignment requests.
* **Processing:** Compares local agent file lists with database records; accepts binary image uploads (up to 25 MB); duplicates files to replica directories; executes automatic failover logic on download requests.
* **Output:** Aggregated photo feed, thumbnail streams, replica status metadata.
* **Database Entities:** `DevicePhoto`, `PhotoReplica`, `Device`.
* **Implementation Status:** **Fully Implemented**.

### Module 5: Distributed Compute Engine (`app.modules.devices.compute_router` & `service`)
* **Purpose:** Ingests compute job requests, enforces job type whitelisting, executes greedy load-balanced scheduling, coordinates lease-based claims, and ingests execution telemetry.
* **Input:** Job type, JSON payload, hardware constraints (GPU, AI, RAM).
* **Processing:** Resolves target device; persists job in `queued` state; serves pending jobs to agents; manages lease renewals; updates job records with execution results.
* **Output:** Task status responses, execution time benchmarks, execution output data.
* **Database Entities:** `ComputeJob`, `Device`, `Heartbeat`.
* **Implementation Status:** **Fully Implemented**.

### Module 6: Autonomic Background Monitoring Daemon (`app.modules.devices.background`)
* **Purpose:** Background worker maintaining system integrity and cleaning orphaned state.
* **Input:** Current UTC clock, database tables (`devices`, `compute_jobs`).
* **Processing:** Identifies devices with stale heartbeats ($> 30\text{s}$) and marks them `offline`; identifies running compute jobs with expired leases and resets them to `queued`.
* **Output:** Terminal diagnostic logs, updated database states.
* **Database Entities:** `Device`, `ComputeJob`.
* **Implementation Status:** **Fully Implemented**.

---

## 16. Comprehensive API & Database Documentation

### REST API Endpoint Reference

#### Authentication Endpoints
* **`POST /api/v1/auth/register`**
  * *Purpose:* Register a new user account.
  * *Request Body:* `{"email": "user@example.com", "password": "SecurePassword123!"}`
  * *Response (201 Created):* `{"id": "uuid", "email": "user@example.com", "is_active": true}`
  * *Errors:* `409 Conflict` (Email already registered), `422 Unprocessable Entity`.
* **`POST /api/v1/auth/login`**
  * *Purpose:* Authenticate user and issue JWT.
  * *Request Body:* `{"email": "user@example.com", "password": "SecurePassword123!"}`
  * *Response (200 OK):* `{"access_token": "eyJhbGci...", "token_type": "bearer"}`
  * *Errors:* `401 Unauthorized` (Invalid credentials).
* **`GET /api/v1/auth/me`**
  * *Purpose:* Fetch current user profile.
  * *Auth:* Bearer JWT required.
  * *Response (200 OK):* `{"id": "uuid", "email": "user@example.com", "is_active": true}`

#### Device Governance Endpoints
* **`POST /api/v1/devices`**
  * *Purpose:* Register a new pending device.
  * *Auth:* Bearer JWT.
  * *Request Body:* `{"name": "Home-Server"}`
  * *Response (201 Created):* `{"id": "uuid", "name": "Home-Server", "status": "pending"}`
* **`GET /api/v1/devices`**
  * *Purpose:* List all devices owned by user with latest metrics.
  * *Auth:* Bearer JWT.
  * *Response (200 OK):* Array of device objects with nested `latest_metrics`.
* **`POST /api/v1/devices/{device_id}/pairing-code`**
  * *Purpose:* Generate ephemeral 6-digit pairing code.
  * *Auth:* Bearer JWT.
  * *Response (200 OK):* `{"code": "592814", "expires_at": "2026-10-27T04:00:00Z"}`
* **`POST /api/v1/devices/pair`**
  * *Purpose:* Agent pairing endpoint (code-for-token exchange).
  * *Auth:* None (Public with pairing code).
  * *Request Body:* `{"pairing_code": "592814", "hostname": "Desktop-Win", "os": "Windows-11", "agent_version": "1.0.0"}`
  * *Response (200 OK):* `{"device_id": "uuid", "device_token": "raw_32_byte_token"}`
  * *Errors:* `400 Bad Request` (Invalid or expired code).
* **`POST /api/v1/devices/{device_id}/heartbeat`**
  * *Purpose:* Ingest periodic hardware telemetry.
  * *Auth:* Device Bearer Token (`device_token_hash` validation).
  * *Request Body:* Telemetry JSON (CPU, RAM, Disk, GPU, AI runtimes).
  * *Response (200 OK):* `{"status": "online", "last_seen": "timestamp"}`
* **`GET /api/v1/devices/{device_id}/metrics/history?minutes=5`**
  * *Purpose:* Query historical telemetry for charts.
  * *Auth:* Bearer JWT.
  * *Parameters:* `minutes` (5, 30, or 60).
  * *Response (200 OK):* Time-series array of CPU, RAM, Disk utilization.

#### Compute & Distributed Task Endpoints
* **`POST /api/v1/compute/jobs`**
  * *Purpose:* Dispatch a compute task (manual target or auto-scheduled).
  * *Auth:* Bearer JWT.
  * *Request Body:* `{"target_device_id": null, "job_type": "prime_count", "payload": {"n": 100000}, "require_gpu": false, "require_ai": false}`
  * *Response (200 OK):* Job dictionary containing job ID and assigned device.
  * *Errors:* `400 Bad Request` (Job type not whitelisted), `409 Conflict` (No online device available).
* **`POST /api/v1/compute/jobs/batch`**
  * *Purpose:* Dispatch up to 100 tasks round-robined across pool.
  * *Auth:* Bearer JWT.
  * *Request Body:* `{"job_type": "hash_calc", "payload": {"text": "test"}, "count": 10}`
  * *Response (200 OK):* `{"jobs_created": 10, "jobs": [...]}`
* **`GET /api/v1/compute/pool`**
  * *Purpose:* Get summary of total cluster cores, GPUs, and AI models.
  * *Auth:* Bearer JWT.
  * *Response (200 OK):* `{"total_devices": 3, "online_devices": 2, "total_cpu_cores": 16, "gpu_devices": 1, "ai_devices": 1, ...}`
* **`GET /api/v1/compute/jobs/pending`**
  * *Purpose:* Polled by agent to fetch assigned queued jobs.
  * *Auth:* Device Bearer Token.
  * *Response (200 OK):* Array of pending jobs for calling device.
* **`POST /api/v1/compute/jobs/{job_id}/claim`**
  * *Purpose:* Claim a job and establish a 2-minute lease lock.
  * *Auth:* Device Bearer Token.
  * *Response (200 OK):* `{"id": "uuid", "status": "running"}`
* **`POST /api/v1/compute/jobs/{job_id}/complete`**
  * *Purpose:* Submit computation output and execution telemetry.
  * *Auth:* Device Bearer Token.
  * *Request Body:* `{"status": "completed", "result": {...}, "error_message": null}`
  * *Response (200 OK):* `{"id": "uuid", "status": "completed"}`

#### Photo & Media Storage Endpoints
* **`GET /api/v1/photos`**
  * *Purpose:* List aggregated photos across all mesh devices.
  * *Auth:* Bearer JWT.
  * *Response (200 OK):* Array of photo records with replica status metadata.
* **`POST /api/v1/photos/{photo_id}/protect`**
  * *Purpose:* Designate a replica node and duplicate photo file.
  * *Auth:* Bearer JWT.
  * *Request Body:* `{"replica_device_id": "uuid"}`
  * *Response (200 OK):* `{"photo_id": "uuid", "replica_id": "uuid", "status": "available"}`
* **`GET /api/v1/photos/{photo_id}/download`**
  * *Purpose:* Download photo with automatic replica failover.
  * *Auth:* Bearer JWT.
  * *Response (200 OK):* Binary image stream with failover headers.

---

## 17. Security Analysis & Threat Modeling

### Implemented Protections
1. **Zero Raw Token Storage:** The orchestrator never stores plaintext agent tokens. When paired, the raw 32-byte token is returned once to the agent. The database stores strictly its SHA-256 digest (`device_token_hash`). When authenticating via `get_current_device()`, the incoming token is hashed and queried, nullifying database breach risks.
2. **Password Hardening via Argon2id:** Passwords are hashed using the state-of-the-art Argon2-cffi algorithm, configured with memory-hard parameters that neutralize GPU-accelerated dictionary attacks.
3. **Directory Traversal Mitigation:** Storage path handling in `photo_router.py` and `transfer_router.py` explicitly normalizes paths using `os.path.abspath` and verifies that the resolved target string begins with the allowed root directory (`full_path.startswith(ROOT + os.sep)`). Any path containing `../` attempts is rejected with `403 Forbidden`.
4. **Strict Compute Job Whitelisting:** Arbitrary code invocation is strictly prevented. Incoming jobs are validated against `ALLOWED_JOB_TYPES = {"ping", "system_info", "prime_count", "hash_calc", "python_script", "image_metadata", "image_hash", "image_resize", "file_hash", "file_size", "ai_inference"}`.
5. **Subprocess Isolation & Resource Capping:** User Python scripts run inside ephemeral subprocesses in isolated temporary directories. Global environment variables are stripped, execution time is capped at 30 seconds (maximum 120s), and memory-exhausting print loops are truncated at 100 KB.
6. **Time-Bounded Pairing Window:** Pairing codes are 6-digit numeric PINs that expire within 10 minutes and are permanently invalidated immediately upon successful pairing.
7. **File Size Enforcement:** Direct transfers are capped at 100 MB; photo sync uploads are capped at 25 MB. Files exceeding these limits are terminated mid-stream with `413 Request Entity Too Large` and temporary buffers are cleaned from disk.

### Security Vulnerabilities & Proposed Improvements

| Vulnerability Domain | Current Implementation Limitation | Attack Vector / Risk | Proposed Production Enhancement |
| :--- | :--- | :--- | :--- |
| **Transport Layer Security** | Local development defaults to plaintext HTTP (`http://127.0.0.1:8000`). | Man-in-the-Middle (MitM) sniffing on unencrypted LANs. | Enforce TLS 1.3 via Let's Encrypt / automated reverse-proxy certificate injection. |
| **Subprocess Network Access** | Python sandbox uses OS subprocess without network namespace isolation. | Script could theoretically issue outbound HTTP requests to internal LAN services. | Wrap agent task execution inside lightweight Docker containers or Linux `unshare` network namespaces. |
| **Rate Limiting** | Authentication and pairing routes have no rate limiting in the application code. | Brute-force attacks against 6-digit pairing codes ($10^6$ combinations within 10 minutes). | Integrate `slowapi` or Redis-based sliding-window rate limiting (e.g., 5 pairing attempts per IP/min). |
| **At-Rest Encryption** | Files stored in `storage/` are stored as raw binary files on the host disk. | Physical theft of the host server allows direct inspection of files on disk. | Implement AES-256-GCM envelope encryption at rest, deriving keys from the user's master password. |

---

## 18. Scalability & Production Architecture

### Evolution Strategy across Deployment Phases

```
STAGE 1: COLLEGE PROTOTYPE (Current)
Single Host | SQLite/PostgreSQL | Local Disk Staging | 1-5 Devices
                      │
                      ▼
STAGE 2: SMALL DEPLOYMENT (Homelab / Small Office)
FastAPI (Gunicorn Workers) | PostgreSQL Container | Redis Cache | 5-25 Devices
                      │
                      ▼
STAGE 3: GROWING APPLICATION (Community Mesh / Multi-Tenant)
Nginx Load Balancer | Multiple Hub Replicas | Managed Postgres & Redis | MinIO Object Store | 50-500 Devices
                      │
                      ▼
STAGE 4: ENTERPRISE-SCALE HYBRID MESH
Global Anycast DNS | Kubernetes Control Plane | Distributed ScyllaDB/CockroachDB | S3 Storage | 10,000+ Devices
```

### Detailed Stage Breakdown

#### Stage 1: College Prototype (Current Implementation)
* **Architecture:** Monolithic FastAPI application running via single-worker Uvicorn; PostgreSQL 17 and Redis 8 orchestrated via Docker Compose; files staged directly on local filesystem directories (`storage/photos`, `storage/transfers`).
* **Scale Capacity:** 1–10 connected client devices; single tenant; sub-second responses on gigabit local networks.
* **Bottlenecks:** Single-thread Uvicorn worker; synchronous disk I/O on large file streams; lack of database connection pooling metrics.

#### Stage 2: Small Homelab / Small Office Deployment
* **Enhancements Needed:** Deploy FastAPI behind Gunicorn with 4 Uvicorn worker processes (`gunicorn -w 4 -k uvicorn.workers.UvicornWorker`); configure PostgreSQL connection pooling (`pool_size=20, max_overflow=10`); implement Redis-based sliding window rate-limiting.
* **Scale Capacity:** 10–50 concurrent devices; multiple user accounts; handling continuous telemetry streaming without performance degradation.

#### Stage 3: Growing Multi-Tenant Application
* **Enhancements Needed:** Decouple file storage from the hub host by integrating an S3-compatible local object store (MinIO) or distributed filesystem (Ceph); introduce Celery / Redis Streams for asynchronous compute scheduling; deploy Nginx as a reverse proxy terminating SSL/TLS certificates and caching static dashboard assets.
* **Scale Capacity:** 100–1,000 devices; automated multi-region backup pipelines.

#### Stage 4: Large-Scale Distributed Cloud Cooperative
* **Enhancements Needed:** Shift from centralized file staging to true Peer-to-Peer direct streaming using WebRTC DataChannels or STUN/TURN hole-punching orchestrated via the hub; partition database using Citus or CockroachDB for distributed relational sharding; employ Kafka for high-throughput telemetry ingestion.
* **Scale Capacity:** 10,000+ personal devices operating in a peer-to-peer compute grid.

---

## 19. Deployment Architecture

### Current Deployment Architecture (Implemented)
The project is currently configured for rapid local orchestration using Docker Compose for dependencies and native Python/Node runtimes for applications.

```mermaid
graph TD
    subgraph Docker_Compose_Boundary ["Docker Compose Host"]
        PGContainer["homemesh-postgres: postgres:17<br>Exposed Port: 15432 (Internal: 5432)<br>Volume: postgres-data"]
        RedisContainer["homemesh-redis: redis:8<br>Exposed Port: 6380 (Internal: 6379)<br>Volume: redis-data"]
    end

    subgraph Host_System ["Host Operating System"]
        FastAPIServer["HomeMesh API (Uvicorn)<br>Port: 8000 | Python 3.13"]
        ReactClient["Frontend Dev Server (Vite)<br>Port: 5173 | Node.js / React 19"]
        LocalStorage["Local Storage Volumes<br>/storage/photos & /storage/transfers"]
    end

    subgraph Remote_Nodes ["Remote Client Hardware"]
        ClientAgent["HomeMesh Python Agent<br>AsyncIO Daemon (No listening ports)"]
    end

    FastAPIServer -- "psycopg connection" --> PGContainer
    FastAPIServer -- "redis connection" --> RedisContainer
    FastAPIServer -- "Direct File I/O" --> LocalStorage
    ReactClient -- "HTTP Proxy / CORS" --> FastAPIServer
    ClientAgent -- "HTTP REST Calls (Port 8000)" --> FastAPIServer
```

### Proposed Production Deployment Architecture

```mermaid
graph TB
    subgraph Edge_Network ["Public Internet / CDN"]
        Cloudflare["Cloudflare CDN & DDoS Shield<br>(SSL/TLS Termination, Anycast DNS)"]
    end

    subgraph Production_Cloud_VPC ["Production Cloud Infrastructure (AWS / GCP / Bare Metal)"]
        NginxProxy["Nginx Reverse Proxy & Load Balancer<br>Rate Limiting, Gzip, Security Headers"]
        
        subgraph App_Cluster ["Application Cluster (Containerized)"]
            Hub1["HomeMesh API Instance 1<br>(Gunicorn + Uvicorn)"]
            Hub2["HomeMesh API Instance 2<br>(Gunicorn + Uvicorn)"]
        end

        subgraph Managed_Data_Tier ["Managed Data Tier"]
            ManagedPG[("Managed PostgreSQL 17 Cluster<br>Primary-Replica Replication + WAL Backups")]
            ManagedRedis[("Managed Redis Cluster<br>Sentinel High Availability")]
            ObjectStore[("S3 / MinIO Distributed Object Storage<br>Encrypted Photo & Transfer Blobs")]
        end
    end

    subgraph Edge_Devices ["User Home Hardware (Mesh Agents)"]
        Home1["Home Desktop (RTX 4090, Ollama)"]
        Home2["Laptop (M2 Mac)"]
        Home3["Raspberry Pi 4 (NAS Mount)"]
    end

    Cloudflare --> NginxProxy
    NginxProxy --> Hub1
    NginxProxy --> Hub2
    Hub1 --> ManagedPG
    Hub2 --> ManagedPG
    Hub1 --> ManagedRedis
    Hub2 --> ManagedRedis
    Hub1 --> ObjectStore
    Hub2 --> ObjectStore

    Home1 -- "Outbound WSS / HTTPS" --> Cloudflare
    Home2 -- "Outbound WSS / HTTPS" --> Cloudflare
    Home3 -- "Outbound WSS / HTTPS" --> Cloudflare
```

---

## 20. Testing and Evaluation

### Testing Strategy & Plan
The testing methodology implements a multi-tier verification framework spanning isolated unit logic, end-to-end integration tests, and agent execution harnesses.

* **Unit Testing:** Validates standalone helper routines (Argon2 hashing, JWT signing/decoding, whitelist checks, compute math).
* **Integration Testing:** Tests database repositories, API routers, and background monitoring tasks against mock or live test databases using `httpx.AsyncClient`.
* **Agent Harness Testing:** Mocks OS sensor values (`psutil`) and verifies that capability detectors (`pynvml`, WMIC, Ollama) degrade gracefully without throwing uncaught exceptions.

### Empirical Test Execution Matrix

| Test ID | Test Category | Feature / Routine | Input Condition | Expected System Behavior | Actual Result | Verification Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-01** | Unit | `test_allowed_job_types` | Inspect `ALLOWED_JOB_TYPES` set | Whitelist must contain `ping`, `prime_count`, `python_script`, `ai_inference`; must reject `arbitrary_eval` | Matches whitelist exactly; rejects untrusted types | **Verified PASS** (Automated) |
| **TC-02** | Unit | `test_find_best_device_selects_lowest_cpu` | 2 devices: Dev 1 (85% CPU), Dev 2 (15% CPU) | Scheduler selects Dev 2 based on lowest instantaneous CPU load | Dev 2 returned | **Verified PASS** (Automated) |
| **TC-03** | Unit | `test_find_best_device_gpu_requirement` | 2 devices: Dev A (CPU 5%, No GPU), Dev B (CPU 50%, RTX 4090) | With `require_gpu=True`, scheduler ignores Dev A and selects Dev B | Dev B returned | **Verified PASS** (Automated) |
| **TC-04** | Unit | `test_get_ai_device_with_model` | 2 devices: Node 1 (has `mistral`), Node 2 (has `llama3`) | Requesting model `llama3` returns Node 2 | Node 2 returned | **Verified PASS** (Automated) |
| **TC-05** | Agent Unit | `test_compute_prime_count` | Payload `{"n": 1000}` | Correct prime count of 168 returned with elapsed wall-clock milliseconds | Prime count = 168; status = "completed" | **Verified PASS** (Automated) |
| **TC-06** | Agent Unit | `test_compute_python_script_sandbox` | Script: `print('Hello from sandboxed HomeMesh worker!')` | Code executes in isolated temp folder; output captured in `stdout`; exit code 0 | String captured; exit code 0 | **Verified PASS** (Automated) |
| **TC-07** | Agent Unit | `test_compute_python_script_error_handling` | Script: `raise ValueError('Custom test error')` | Execution fails gracefully; exit code $\ne 0$; `stderr` captures traceback | Error captured in `stderr`; status = "failed" | **Verified PASS** (Automated) |
| **TC-08** | Agent Unit | `test_compute_missing_file_handling` | File hash on `/nonexistent/path/file.dat` | Fails gracefully without throwing uncaught exception | Status = "failed"; error = "File not found" | **Verified PASS** (Automated) |
| **TC-09** | Integration | `offline_monitor` Staleness Check | Device `last_seen` timestamp artificially aged by 35 seconds | Monitor transitions device status from `online` to `offline` | Device status updated to `offline` | **Verified PASS** (Manual Live Test) |
| **TC-10** | Integration | Lease Expiry Job Recovery | Compute job in `running` status with `lease_expires_at` in the past | Monitor resets job status to `queued`, clearing device claim | Job reset to `queued` | **Verified PASS** (Manual Live Test) |
| **TC-11** | Integration | Photo Replica Failover | Primary photo file deleted on disk; replica exists in `storage/photos/replicas` | GET request serves replica file with header `X-HomeMesh-Source: replica` | Replica streamed with custom header | **Verified PASS** (Manual Live Test) |
| **TC-12** | Security | Path Traversal Injection | Request file download with `../../etc/passwd` in filename | System catches path normalization failure and rejects with `403 Forbidden` | `403 Forbidden` returned | **Verified PASS** (Automated Guard) |

---

## 21. Expected Output & Demonstrated Behavior

### Demonstrated User Interface Behaviors

#### 1. Operations Dashboard
* **Dynamic Network Topology Mesh:** An interactive SVG-rendered diagram displaying the HomeMesh Central Hub as a focal node connected via animated dash-lines to each paired device. Devices display green status rings for `online` and amber for `offline`.
* **Hardware Quick Stats:** Cards summarizing Total Mesh Devices, Active Online Nodes, Aggregated Storage Bytes across partitions, GPU acceleration presence, and active AI runtimes.
* **Device Action Cards:** Displays individual machine names, operating system icons (Windows, Apple, Linux), instantaneous CPU/RAM usage meters, and action shortcuts.

#### 2. Device Details & Historical Analytics
* **Telemetry Line Charts:** Powered by Recharts, rendering multi-line graphs tracking CPU, RAM, and Disk percentage utilization across 5-minute, 30-minute, and 60-minute historical viewing intervals.
* **Storage Mount Meters:** Displays individual mounted partitions (e.g., `C:\`, `D:\`, `/`), visual usage bars, and numerical indicators (Used GB vs Total GB).
* **Device Local Media Stream:** Displays photos cataloged by that specific device's agent daemon.

#### 3. Distributed Compute Console
* **Cluster Capability Matrix:** Summarizes total available CPU cores across all nodes, total GPU-accelerated devices, active Ollama nodes, and queued compute jobs.
* **Interactive Job Dispatcher:** Allows users to select from 11 whitelisted task types, supply JSON parameters or Python code in a code editor, specify constraints, or dispatch batch jobs (up to 100).
* **Live Job Monitor:** A real-time data table listing Job ID, Target Machine, Execution Machine, Type, Status Badges (Green for Completed, Blue for Running, Amber for Queued, Red for Failed), and expandable cards displaying structured JSON results, execution time, and stdout/stderr console output.

#### 4. Photo Vault with Redundancy Protection
* **Centralized Photo Grid:** Consolidates images from all household devices into a clean, searchable media library.
* **Protection Modal:** Users click a Shield icon to "Protect Photo," prompting them to choose a secondary device. Once replicated, the badge updates to a green "Shield Check," indicating dual-node redundancy.

---

## 22. Real-World Use Cases

### Use Case 1: Private Family Media Vault & Automatic Cloud Backup
* **User Profile:** A family seeking to preserve personal smartphone photos and home videos without paying $120/year to Apple iCloud or Google One.
* **Existing Pain Point:** Storage limits reached; concerns over commercial providers analyzing family photos for facial recognition or behavioral profiling.
* **How HomeMesh Helps:** An agent runs on the family desktop and another on a low-power home NAS. Photos taken on laptops or imported from phones automatically synchronize. By designating the NAS as a replica device, family photos exist in two independent physical locations. If the desktop hard drive fails, downloads automatically fall back to the NAS.

### Use Case 2: Academic & Homelab Distributed Compute Clustering
* **User Profile:** Computer science students or researchers running parameter sweeps, Monte Carlo simulations, or large-scale cryptographic hashing.
* **Existing Pain Point:** A single student laptop overheats and takes 14 hours to complete serial computations, while other desktop computers in the student lab sit completely idle.
* **How HomeMesh Helps:** The student installs HomeMesh agents across their laptop, home desktop, and a friend's workstation. Using the batch dispatch API, 100 simulation runs are split evenly across the pool. The scheduler dispatches tasks to whichever machine has the lowest CPU load, cutting total runtime by 70%.

### Use Case 3: Private Edge AI Inference Cluster (Local LLM Offloading)
* **User Profile:** Developers needing Large Language Model assistance for code summarization or automated document parsing without leaking proprietary code to OpenAI or Anthropic.
* **Existing Pain Point:** Lightweight developer laptops lack dedicated GPUs and cannot run 8-billion parameter models locally without extreme thermal throttling.
* **How HomeMesh Helps:** The developer's gaming desktop (equipped with an NVIDIA RTX 4080) runs the HomeMesh agent and Ollama. The developer issues AI inference jobs from their ultrabook while traveling. HomeMesh identifies the desktop's active Ollama instance, dispatches the prompt, and returns the generated tokens within seconds—all within the user's private network boundary.

---

## 23. Market Potential & Commercial Feasibility

### Target Market Segmentation
1. **Tech Enthusiasts & Homelabbers:** Millions of active self-hosters running home servers who want simplified, unified orchestration without the overhead of enterprise Kubernetes.
2. **Privacy-Conscious Consumers & Families:** Households seeking automated, multi-device backup solutions that guarantee absolute personal privacy and eliminate recurring subscriptions.
3. **Small & Medium Engineering Firms (SMBs):** Small studios (architecture, software, creative) needing to share files and offload rendering/compute tasks across office workstations during non-working hours.

### Competitive Landscape

| Product / Competitor | Category | Strengths | Critical Weaknesses vs. HomeMesh |
| :--- | :--- | :--- | :--- |
| **Nextcloud** | Self-Hosted Suite | Rich feature ecosystem (Calendar, Contacts, Office suite). | Monolithic PHP architecture; high memory consumption; complex setup; lacks dynamic distributed compute and AI model routing. |
| **Synology DSM** | Hardware NAS Appliance | Polished turn-key user experience; robust hardware. | Expensive proprietary hardware lock-in; cannot aggregate compute power of existing personal Windows/Mac laptops. |
| **Petals / Akash Network** | Decentralized Compute | Blockchain/P2P compute sharing. | Complex cryptocurrency payment requirements; public data exposure; completely unsuited for private home data storage. |
| **Tailscale / ZeroTier** | Mesh VPN | Exceptional low-friction peer networking. | Pure network layer only; does not provide file storage abstractions, photo synchronization, or compute scheduling. |

### Commercial Feasibility & MVP Strategy
* **Phased Go-to-Market (GTM):**
  * *Phase 1 (Open Source Community Core):* Release HomeMesh as an open-source project on GitHub to drive community adoption, bug reporting, and third-party agent development.
  * *Phase 2 (HomeMesh Pro Cloud Relay):* Introduce an optional hosted relay subscription ($3–$5/month) providing zero-configuration NAT-traversal relays and encrypted mobile push notifications for users who cannot or do not wish to self-host the central hub.
  * *Phase 3 (Turn-Key Hardware Plug):* Partner with single-board computer manufacturers to ship pre-configured "HomeMesh Hub" hardware appliances for non-technical consumers.

---

## 24. Advantages and Limitations

### Verified Advantages
1. **Zero Hardware Capital Expenditure:** Operates on 100% existing consumer hardware (laptops, PCs, Raspberry Pis).
2. **Absolute Data Privacy:** Files and personal photos remain exclusively on user-owned physical hardware.
3. **Outbound-Only Security Posture:** Client nodes never open incoming ports, bypassing firewall configuration hurdles.
4. **Greedy Load-Balanced Compute:** Automatically routes heavy computational tasks to machines with the lowest CPU load.
5. **Autonomic Fault Tolerance:** Rapid 30-second offline detection and automatic 2-minute lease recovery for crashed tasks.
6. **Built-in Local AI Acceleration:** Discovers and routes inference prompts to local Ollama LLMs automatically.

### Documented Technical Limitations
1. **Central Hub Dependency (Control Plane Single Point of Failure):** While execution is distributed, the metadata control plane currently relies on a single central FastAPI/PostgreSQL hub. If the hub is offline, nodes cannot coordinate.
2. **Staged Transfer Overhead:** Transfers currently stage files on the hub disk before the target agent downloads them. Pure peer-to-peer direct streaming across local LAN is not yet implemented.
3. **No Automatic Block-Level Striping:** Photos and files are replicated as whole units rather than erasure-coded chunks ($k+m$), requiring duplicate full-file storage space.
4. **Subprocess Sandbox Boundaries:** Python script execution relies on OS subprocess limits and environment stripping rather than hardware-isolated microVMs (e.g., Firecracker) or Linux container namespaces.

---

## 25. Future Enhancements Roadmap

### Short-Term Enhancements (Next 1–3 Months)
* **Direct LAN Peer-to-Peer Streaming:** Implement direct TCP/WebRTC streaming for transfers between devices on the same subnet, bypassing central hub disk staging entirely.
* **Automated Agent Binary Packaging:** Package the Python agent into single-file self-updating executables using PyInstaller for Windows (`.exe`), macOS (`.dmg`), and Linux (`.AppImage`).
* **Enhanced Rate Limiting:** Enforce sliding-window IP rate limiting on pairing and authentication endpoints using Redis.

### Medium-Term Enhancements (Next 3–6 Months)
* **Mobile Node Client (iOS & Android):** Develop native mobile agents (using Flutter / React Native) to automatically sync mobile camera rolls to the home mesh.
* **Block-Level Erasure Coding:** Implement Reed-Solomon $(4+2)$ erasure coding to split files across multiple home machines, maximizing storage efficiency.
* **MicroVM Task Sandboxing:** Wrap sandboxed compute tasks inside lightweight Linux microVMs (Firecracker or WebAssembly runtimes) for absolute execution security.

### Long-Term Enhancements (Next 6–12 Months)
* **Decentralized Control Plane (Raft Consensus):** Eliminate the central hub server by embedding an embedded Raft consensus engine (e.g., PySyncObj) directly within member nodes.
* **Distributed Model Sharding:** Split multi-billion parameter neural network layers across multiple household computers to run large AI models collaboratively over local high-speed Wi-Fi 6 networks.

---

## 26. Project Feasibility Study

1. **Technical Feasibility:** **High**. The core architecture is fully implemented, verified, and demonstrated. FastAPI, PostgreSQL, AsyncIO, and React 19 are proven industry standards with exceptional ecosystem stability.
2. **Operational Feasibility:** **High**. The zero-configuration pairing handshake requires only a 6-digit code, making node enrollment accessible even to non-technical end users.
3. **Economic Feasibility:** **Exceptional**. Development and operational costs are nearly zero for self-hosters. The system eliminates recurring commercial storage subscriptions.
4. **Scalability Feasibility:** **Moderate to High**. The current architecture easily supports dozens of devices per household. Transitioning to stage 3/4 requires moving from hub-staged file transfers to peer-to-peer data channels.
5. **Commercial Feasibility:** **Strong**. Accelerating consumer dissatisfaction with cloud subscription prices and heightened awareness of corporate AI data harvesting create a receptive market.

---

## 27. Conclusion

The **HomeMesh** project successfully designs, implements, and evaluates a viable, resilient, and secure distributed personal cloud platform that bridges the gap between expensive, privacy-invasive commercial clouds and excessively complex enterprise clustering frameworks. 

By decoupling the metadata control plane from asynchronous client execution daemons, HomeMesh achieves zero-configuration node onboarding, dynamic multi-attribute hardware monitoring, intelligent compute load balancing, local AI accelerator pooling, and resilient media storage with automatic replica failover. The platform proves that consumer-grade personal computing hardware—often dismissed as fragmented and volatile—can be organized into an autonomic, fault-tolerant cooperative. 

HomeMesh stands as a complete, functional, and academically rigorous final-year engineering capstone project, with clear commercial potential and a well-defined architectural roadmap for future distributed systems research.

---

## 28. References

```
========================================================================================
                               ACADEMIC & TECHNICAL REFERENCES
========================================================================================
```

1. **[FastAPI]** Ramírez, S. (2024). *FastAPI: Modern, High-Performance Web Framework for Python.* Official Documentation. Available: https://fastapi.tiangolo.com. Relevance: Architectural foundation for HomeMesh asynchronous control plane and OpenAPI routing.
2. **[PostgreSQL]** The PostgreSQL Global Development Group. (2024). *PostgreSQL 17.0 Documentation: Relational Database System.* PostgreSQL.org. Available: https://www.postgresql.org/docs/17/. Relevance: Informs database schema modeling, ACID transactions, and UUID primary key indexing.
3. **[Argon2]** Biryukov, A., Dinu, D., & Khovratovich, D. (2016). *Argon2: New Generation of Memory-Hard Functions for Password Hashing and Proof-of-Work Applications.* IEEE European Symposium on Security and Privacy (EuroS&P), pp. 293–302. DOI: 10.1109/EuroSP.2016.31. Relevance: Underpins user password hashing security and offline brute-force mitigation in `app.core.security.passwords`.
4. **[JSON Web Tokens]** Jones, M., Bradley, J., & Sakimura, N. (2015). *JSON Web Token (JWT).* RFC 7519, Internet Engineering Task Force (IETF). DOI: 10.17487/RFC7519. Relevance: Specifies stateless token format utilized in HomeMesh user session authorization.
5. **[SQLAlchemy]** Bayer, M. (2023). *SQLAlchemy 2.0: Unified Declarative Architecture and Modern Database Tooling for Python.* Available: https://docs.sqlalchemy.org/en/20/. Relevance: Governs type-safe relational database object mapping and connection lifecycle in HomeMesh.
6. **[Redis]** Redis Ltd. (2024). *Redis Architecture and In-Memory Data Structures Reference.* Available: https://redis.io/docs/. Relevance: Provides architectural basis for memory caching and future pub/sub event distribution.
7. **[AsyncIO]** Python Software Foundation. (2024). *Asynchronous I/O, Event Loop, and Concurrency in Python 3.13.* Python Documentation. Available: https://docs.python.org/3/library/asyncio.html. Relevance: Enables concurrent multi-loop agent execution without thread thrashing.
8. **[Psutil]** Rodola, J. (2024). *psutil: Cross-Platform Process and System Utilities for Python.* Available: https://github.com/giampaolo/psutil. Relevance: Used by the agent heartbeat loop for CPU frequency, RAM bytes, and disk partition extraction.
9. **[React]** Meta Platforms Inc. (2024). *React 19 Documentation: Declarative UI Architecture.* React.dev. Available: https://react.dev. Relevance: Component architecture used for the HomeMesh web operations console.
10. **[Vite]** You, E. (2024). *Vite: Next Generation Frontend Tooling.* Vitejs.dev. Available: https://vitejs.dev. Relevance: Build tooling and Hot Module Replacement engine for the frontend dashboard.
11. **[Tailwind CSS]** Wathan, A. et al. (2024). *Tailwind CSS v4: Utility-First CSS Framework Engine.* Tailwindlabs.com. Available: https://tailwindcss.com. Relevance: Provides utility-first styling token system for the dark-mode dashboard interface.
12. **[Recharts]** Recharts Group. (2024). *Recharts: Redefined Chart Library Built on React and SVG.* Available: https://recharts.org. Relevance: Powers real-time hardware telemetry visualization charts in the device detail view.
13. **[Ollama]** Ollama Project. (2024). *Ollama: Get Up and Running with Large Language Models Locally.* Available: https://ollama.com. Relevance: Provides local AI neural execution backend discovered and routed by HomeMesh.
14. **[NVIDIA NVML]** NVIDIA Corporation. (2023). *NVML API Reference Guide: NVIDIA Management Library.* NVIDIA Developer Zone. Available: https://developer.nvidia.com/management-library-nvml. Relevance: Technical specification for GPU VRAM and core detection in `agent/app/capability_detector.py`.
15. **[Distributed Systems]** Tanenbaum, A. S., & Van Steen, M. (2017). *Distributed Systems: Principles and Paradigms (3rd ed.).* CreateSpace Independent Publishing. Relevance: Informs HomeMesh fault tolerance, heartbeating, and decentralized resource pooling theory.
16. **[Cloud Storage Security]** Kamara, S., & Lauter, K. (2010). *Cryptographic Cloud Storage.* Financial Cryptography and Data Security, LNCS vol 6054, Springer, pp. 136–149. DOI: 10.1007/978-3-642-14992-4_13. Relevance: Contextualizes privacy and cryptographic requirements in personal distributed storage.
17. **[Sieve of Eratosthenes]** Sorenson, J. (1990). *An Introduction to Prime Number Sieves.* Computer Sciences Technical Report #909, University of Wisconsin-Madison. Relevance: Theoretical framework for CPU integer benchmarking implemented in `_execute_prime_count`.
18. **[RESTful APIs]** Fielding, R. T. (2000). *Architectural Styles and the Design of Network-based Software Architectures.* Doctoral Dissertation, University of California, Irvine. Relevance: Governs URI structuring, HTTP verbs, and status codes across the HomeMesh REST API.
19. **[Fault Tolerant Computing]** Avizienis, A., Laprie, J. C., Randell, B., & Landwehr, C. (2004). *Basic Concepts and Taxonomy of Dependable and Secure Computing.* IEEE Transactions on Dependable and Secure Computing, 1(1), pp. 11–33. DOI: 10.1109/TDSC.2004.2. Relevance: Underpins HomeMesh liveness detection and crashed compute lease recovery mechanisms.
20. **[Edge Computing Architecture]** Shi, W., Cao, J., Zhang, Q., Li, Y., & Xu, L. (2016). *Edge Computing: Vision and Challenges.* IEEE Internet of Things Journal, 3(5), pp. 637–646. DOI: 10.1109/JIOT.2016.2579198. Relevance: Supports HomeMesh rationale for processing data and compute locally on consumer edge hardware.

---

## 29. Information Requiring Confirmation

To ensure complete transparency during academic evaluation, the following details represent areas where the codebase provides foundation but production deployment requires user environment confirmation:

1. **Production Network Domain:** Does the final defense demonstration run entirely over local `localhost` / private LAN IP addresses, or will an external domain with public TLS (e.g., via Cloudflare Tunnel) be utilized?
2. **Target Hardware Pool for Defense:** How many physical client nodes will be connected during the live faculty presentation? (Recommended minimum: 2 physical machines, e.g., presenter laptop + secondary lab machine or Raspberry Pi, to vividly demonstrate scheduling and replica failover).
3. **GPU & Ollama Live Demo Availability:** Will the physical demonstration machine possess a local NVIDIA GPU with Ollama installed, or will AI tasks demonstrate the graceful fallback error reporting mechanism implemented in `ai_runtime.py`?
4. **Permanent File Storage Volume Location:** On production hosts, what persistent volume path or external mount will be designated for `PHOTO_STORAGE_ROOT` and `TRANSFER_STORAGE_ROOT`?

---

## 30. Executive Summary & Viva Voce Preparation

### One-Page Executive Summary

HomeMesh is an engineering solution to the modern paradox of consumer computing: individuals pay compounding subscription fees to centralized cloud providers while their own household computers, laptops, and hard drives remain 80% idle. HomeMesh unites these disconnected personal devices into a resilient, private distributed cloud.

The system is constructed on a decoupled three-tier architecture:
1. **The Orchestration Hub:** Built using Python 3.13 and FastAPI, backed by PostgreSQL 17 and Redis 8, managing user authentication, device state, photo metadata, file transfer staging, and compute job dispatching.
2. **The Client Agent Daemon:** A cross-platform background service built with Python AsyncIO and `psutil` that runs with zero open inbound ports, polling the hub, reporting real-time hardware telemetry, scanning image directories, and executing tasks.
3. **The Web Operations Console:** A responsive single-page dashboard built with React 19, TypeScript, and Tailwind CSS v4, providing topological network visualization, historical hardware charts, media vaults, and compute dispatch controls.

Key technical achievements include a zero-trust cryptographic pairing handshake (6-digit PIN exchanged for a SHA-256 hashed 32-byte secret token), an autonomic 30-second offline node detection monitor, an automatic photo replica failover engine ensuring zero user downtime during node dropouts, and an intelligent greedy compute scheduler capable of routing batch tasks and local Ollama LLM inference prompts based on real-time CPU load and hardware accelerator availability. HomeMesh successfully proves that personal hardware can provide dependable, private cloud infrastructure without recurring costs or privacy concessions.

---

### Key Talking Points for Project Review Defense

* **Architecture Decoupling:** Emphasize that HomeMesh separates the *Control/Metadata Plane* (FastAPI/Postgres) from the *Data/Worker Plane* (Agent Daemons). This prevents client failures from crashing the orchestrator.
* **Firewall Invariance:** Highlight that member nodes *never open inbound ports*. Everything is outbound-polled via AsyncIO, meaning HomeMesh functions seamlessly across college Wi-Fi, home routers, and carrier-grade NATs without port forwarding.
* **Security Beyond Plaintext:** Point out that raw agent tokens are *never stored in the database*; only their SHA-256 digests are persisted, matching modern password hashing standards.
* **Dynamic Failover Proof:** Explain the photo replication feature: when a user clicks download on a photo whose primary machine is offline, HomeMesh automatically detects the failure and transparently streams the replica from another node with custom HTTP headers (`X-HomeMesh-Source: replica`).
* **Intelligent Heterogeneous Scheduling:** Clarify that HomeMesh does not do naive round-robin scheduling; it dynamically parses live heartbeats, enforcing boolean GPU/AI filters and routing tasks to the node with the lowest CPU utilization.
* **Zero Commercial Cost:** Underline that HomeMesh transforms existing, owned hardware into a private cloud, achieving complete data sovereignty with zero monthly subscriptions.

---

### Top 10 Viva Voce Questions & Model Answers

#### Q1: "Why did you build HomeMesh with a central FastAPI hub instead of a pure Peer-to-Peer (P2P) architecture like BitTorrent?"
> **Answer:** "A pure P2P architecture requires distributed consensus (like DHT or Raft), which introduces massive network churn and battery drain on intermittently connected consumer devices. Furthermore, consumer devices sit behind strict symmetric NATs and firewalls that block direct peer-to-peer TCP connections. By using a lightweight central hub as a metadata coordinator, we achieve an outbound-only polling security model that bypasses all firewall issues while keeping the agent footprint tiny (< 50 MB RAM). We plan to implement WebRTC direct data channels in v2, using the hub solely for signaling."

#### Q2: "How does HomeMesh handle node failure during a distributed compute job?"
> **Answer:** "HomeMesh implements optimistic lease locking. When an agent claims a task, the status changes to `running` and a lease timestamp is stamped for 2 minutes in the future (`lease_expires_at`). If the agent machine crashes or loses power, it fails to renew the lease. Our background monitor, which runs every 30 seconds, queries for running jobs whose lease has expired, resets their status to `queued`, and clears the execution device ID, allowing a healthy node to immediately reclaim and complete the job."

#### Q3: "What prevents an unauthorized user or rogue agent from stealing data from the mesh?"
> **Answer:** "HomeMesh implements zero-trust security at both tiers. User endpoints require HMAC-SHA256 JWT tokens with 30-minute expiration. Agent communications require Bearer tokens issued via a single-use 6-digit numeric pairing handshake valid for only 10 minutes. Crucially, the backend only stores the SHA-256 hash of the device token. When an agent calls an endpoint, we hash the incoming token and match it against the database hash. Even if our database were leaked, an attacker could not impersonate devices."

#### Q4: "How does the compute scheduler choose which device runs a task?"
> **Answer:** "The scheduler in `compute_service.py` implements a greedy multi-attribute constraint algorithm. It first filters all online devices owned by the user that have compute enabled. It then evaluates the latest heartbeat for each node against task constraints: if the task requires a GPU, it eliminates nodes where `gpu_available` is false; if it requires an AI model, it checks if `ai_runtime` is Ollama and verifies model availability. Finally, it sorts all eligible nodes by instantaneous `cpu_percent` in ascending order and assigns the job to the node with the lowest load."

#### Q5: "What happens if a user tries to download a photo and the device that originally had the photo is turned off?"
> **Answer:** "HomeMesh features automatic replica failover. Users can designate replica devices for important photos, which copies the file to a secondary device's storage bucket. In `photo_router.download_photo`, the system first checks the primary file path. If the primary file is missing or its host is offline, it automatically queries the `photo_replicas` table for an active replica on an online device. If found, it streams the replica file to the user and attaches an `X-HomeMesh-Source: replica` header. The user experiences zero failure."

#### Q6: "Why use Argon2-cffi instead of bcrypt or SHA-256 for user passwords?"
> **Answer:** "Standard SHA-256 has no computational cost and can be brute-forced at billions of hashes per second using consumer GPUs. While bcrypt is good, it is memory-static. Argon2 is the winner of the international Password Hashing Competition; it is memory-hard, meaning it requires significant dedicated RAM to compute each hash, making GPU and ASIC brute-force hardware attacks economically and technically non-viable."

#### Q7: "How do you prevent malicious code execution when running Python compute scripts on member nodes?"
> **Answer:** "First, we enforce a strict whitelist of 11 allowed job types (`ALLOWED_JOB_TYPES`). For `python_script` tasks, we never call `exec()` or `eval()` inside the agent daemon. Instead, the agent writes the script to an ephemeral isolated temporary directory and executes it in an independent OS subprocess with a stripped environment (empty `PYTHONPATH`, redirected `HOME`). We enforce a strict 30-second timeout and cap outputs to 100 KB to prevent infinite loops or memory exhaustion."

#### Q8: "How does HomeMesh detect that a device has gone offline without relying on continuous TCP socket connections?"
> **Answer:** "Agents transmit a lightweight telemetry heartbeat every 10 seconds, updating the device's `last_seen` timestamp in PostgreSQL. The backend runs an asynchronous background task (`offline_monitor`) every 30 seconds. This task queries for devices whose `last_seen` timestamp is older than 30 seconds (`now - 30s`) and automatically transitions their status to `offline`. When the device comes back online, its very next heartbeat immediately restores its status to `online`."

#### Q9: "How does the system discover GPUs and local LLMs on client machines?"
> **Answer:** "In `capability_detector.py`, the agent runs a multi-tier probe. For GPUs, it first attempts to query the official NVIDIA NVML library via `pynvml`. If unavailable, it invokes `nvidia-smi` via subprocess. On Windows, it falls back to querying video controller RAM via `wmic`. For AI runtimes, the agent makes an asynchronous HTTP GET request to `http://localhost:11434/api/tags` (the default Ollama API). If Ollama responds, the agent parses the list of installed model weights (e.g., Llama 3) and includes them in its heartbeat payload."

#### Q10: "What is the difference between direct transfers and photo synchronization?"
> **Answer:** "Direct transfers are push-based workflows initiated by the user from the web dashboard to send arbitrary files (up to 100 MB) to a specific target device. The file stages on the hub, and the target agent polls for and downloads it. Photo synchronization is an automated, pull-based background workflow where the agent continuously scans local image directories (`~/Pictures`), syncs metadata with the hub, uploads missing images (up to 25 MB), and enables multi-node redundancy protection."

---

### Facts That Must Be Verified Before Presenting

1. **Docker Services Running:** Confirm both containers are active:
   * Run: `docker compose ps`
   * Ensure `homemesh-postgres` is healthy on port `15432` and `homemesh-redis` is healthy on port `6380`.
2. **Backend Server Active:**
   * Run from `backend/`: `uv run uvicorn app.main:app --reload`
   * Confirm Swagger documentation is accessible at: `http://127.0.0.1:8000/docs`.
3. **Frontend Server Active:**
   * Run from `frontend/`: `npm run dev`
   * Confirm dashboard is accessible at: `http://localhost:5173`.
4. **Agent Paired and Active:**
   * Run from `agent/`: `python -m app.main`
   * Verify terminal displays periodic: `"Sending heartbeat... CPU: X%"`.
5. **Demonstration Account Created:**
   * Ensure at least one test user account is registered and logged in with devices paired.

---

### Concise Guide for Converting This Documentation into a PowerPoint Presentation

| Slide # | Slide Title | Key Content & Bullet Points (Extract from Documentation) | Suggested Visual / Diagram |
| :--- | :--- | :--- | :--- |
| **Slide 1** | **Title Slide: HomeMesh** | HomeMesh: Distributed Personal Home Cloud<br>Student Names, Roll Numbers, Supervisor Name, Department | High-contrast title card with HomeMesh logo / icon |
| **Slide 2** | **The Problem & Motivation** | • Cloud subscription fatigue ($100+/year)<br>• Data privacy risks & corporate AI scraping<br>• Household hardware sits 80%+ idle | Comparison graphic: Cloud bills vs. Idle home hardware |
| **Slide 3** | **The Proposed Solution** | • Aggregate household laptops, PCs, Pis into a private cloud<br>• Zero-configuration 6-digit numeric pairing<br>• Autonomic health monitoring & load-balanced compute | High-level 3-tier box diagram: Dashboard $\rightarrow$ Hub $\rightarrow$ Agents |
| **Slide 4** | **System Architecture** | • Decoupled Control/Data Plane<br>• Outbound-only agent polling (No firewall issues)<br>• FastAPI + PostgreSQL + Redis + React 19 | Mermaid Architecture Diagram (Section 9) |
| **Slide 5** | **Zero-Trust Security & Pairing** | • One-time 6-digit PIN (10-min expiry)<br>• 32-byte secret token; only SHA-256 hash stored in DB<br>• Argon2 password hashing & stateless JWT | Sequence diagram of Pairing Handshake |
| **Slide 6** | **Entity-Relationship Data Model** | • 8 core relational entities: Users, Devices, Heartbeats, Storage, Photos, Replicas, Transfers, Jobs<br>• UUIDv4 primary keys throughout | Mermaid ER Diagram (Section 10) |
| **Slide 7** | **Dynamic Telemetry & Presence** | • Heartbeats every 10s: CPU, RAM, Disk, GPU, AI<br>• 30-second autonomic offline detection<br>• Historical Recharts graphs (5, 30, 60 mins) | Screenshot of Device Details Resource Charts |
| **Slide 8** | **Media Vault & Replica Failover** | • Auto-sync of device photos (`~/Pictures`)<br>• Multi-device replica protection modal<br>• Seamless download failover if primary node is offline | Flowchart of Replica Download Failover (Section 12) |
| **Slide 9** | **Distributed Compute Scheduling** | • Multi-attribute greedy scheduler (`find_best_device`)<br>• GPU and local Ollama LLM constraint matching<br>• Least-loaded CPU sorting | Pseudocode snippet or DFD Level 2 diagram (Section 11) |
| **Slide 10** | **Subprocess Sandbox & Recovery** | • Whitelist of 11 safe job types (`ALLOWED_JOB_TYPES`)<br>• Isolated temporary directory subprocess execution<br>• 2-minute lease lock recovery for crashed nodes | Table of whitelisted job types & security parameters |
| **Slide 11** | **Live Demonstration Results** | • Photo replication and failover demonstrated<br>• CPU prime benchmark and sandboxed script execution<br>• Batch job dispatching (10–100 tasks) | Screenshots of Compute Console & Green Result Cards |
| **Slide 12** | **Testing & Verification** | • Automated pytest unit tests (Compute, Service, Agent)<br>• Integration tests on offline monitoring and recovery<br>• Security validation against path traversal | Test Execution Table (Section 20) |
| **Slide 13** | **Competitive Analysis & Feasibility** | • Comparison: HomeMesh vs Nextcloud vs Synology<br>• Zero hardware capex; 100% private data sovereignty<br>• Feasibility across technical, economic, and operational axes | Competitive Comparison Table (Section 6 & 23) |
| **Slide 14** | **Future Enhancements Roadmap** | • Short-term: Direct LAN Peer-to-Peer streaming (WebRTC)<br>• Medium-term: Mobile camera auto-sync & Reed-Solomon erasure coding<br>• Long-term: Distributed model layer sharding across PCs | Phased Roadmap Timeline Graphic |
| **Slide 15** | **Conclusion & Summary** | • Summary of project contribution<br>• Proven viable, lightweight distributed edge cloud<br>• Open for Q&A / Review Committee Discussion | "Thank You" slide with GitHub Repository link & author contact |

---
*End of Master Project Documentation — HomeMesh Technical Knowledge Base (SSOT)*
