# HomeMesh: Core Algorithms & Distributed Systems Architecture

> **Technical Reference for Major Project Defense, Viva Voce, and Research Publication**  
> **System Scope:** Autonomic Edge Compute Scheduling, Zero-Knowledge Threshold Storage, and Heterogeneous Map-Reduce Orchestration

---

## Executive Summary

HomeMesh turns heterogeneous personal hardware (desktops, laptops, and Android smartphones) into an autonomic private cloud. Beneath a consumer-friendly interface (one-click **Smart Auto-Select**, **Private Vault Mode**, **Instant Mesh Drop**, and **Turbo Multi-Device Run**), the platform implements three formal distributed-systems algorithms:

1. **MRBLS** — *Multi-Objective Reliability-, Battery-, and Load-Aware Scheduling*
2. **GF(2⁸) $(k, n)$ Threshold Secret Sharing** — *Zero-Knowledge Distributed Vault Storage with Lagrange Interpolation*
3. **HMR-DAG** — *Heterogeneous Map-Reduce Directed Acyclic Graph Orchestration with Merkle-Verified Aggregation*

---

## 1. MRBLS — Multi-Objective Reliability-, Battery-, and Load-Aware Scheduling

### Problem Solved
Naive distributed schedulers select the node with the lowest instantaneous CPU utilization (`min(cpu_percent)`). On heterogeneous personal meshes containing both plugged-in workstations and battery-powered smartphones, greedy CPU selection frequently schedules heavy tasks onto low-battery phones or unstable nodes with high churn, causing mid-job disconnects and tail-latency spikes.

### Mathematical Formulation
For every online, compute-enabled candidate device $d$ satisfying hard capability constraints (GPU availability, AI runtime availability, minimum RAM), MRBLS computes a normalized composite utility score $U(d) \in [0, 1]$:

$$U(d) = 0.40\,S_{\text{CPU}}(d) + 0.20\,S_{\text{RAM}}(d) + 0.25\,S_{\text{Rel}}(d) + 0.15\,S_{\text{Energy}}(d)$$

Where:
- **CPU Headroom Score:** $S_{\text{CPU}}(d) = \max\left(0, 1 - \frac{\text{cpu\_percent}(d)}{100}\right)$
- **Memory Headroom Score:** $S_{\text{RAM}}(d) = \max\left(0, 1 - \frac{\text{memory\_percent}(d)}{100}\right)$
- **Historical Reliability Score:** $S_{\text{Rel}}(d) = \min\left(1, \frac{H_{30\text{m}}(d)}{18}\right)$, where $H_{30\text{m}}(d)$ is the count of continuous heartbeats received in the trailing 30-minute window.
- **Energy Stability Score:**
  $$S_{\text{Energy}}(d) = \begin{cases} 1.0 & \text{if AC-powered or charging} \\ \frac{\text{battery}(d)}{100} \times 0.25 & \text{if discharging and } \text{battery}(d) < 20\% \\ \frac{\text{battery}(d)}{100} & \text{otherwise} \end{cases}$$

The scheduler selects $d^* = \arg\max_d U(d)$ and records lease expiration (2 minutes) for optimistic crash recovery.

### Code Implementation
- Scheduler & utility ranking: [compute_service.py](file:///c:/Users/spmad/OneDrive/Desktop/HomeMesh/backend/app/modules/devices/compute_service.py) (`compute_device_utility`, `rank_devices_mrbls`, `find_best_device`)
- Battery & charging telemetry: [heartbeat_model.py](file:///c:/Users/spmad/OneDrive/Desktop/HomeMesh/backend/app/modules/devices/heartbeat_model.py), [NodeService.java](file:///c:/Users/spmad/OneDrive/Desktop/HomeMesh/android-node/src/com/homemesh/node/NodeService.java), [JoinNode.tsx](file:///c:/Users/spmad/OneDrive/Desktop/HomeMesh/frontend/src/pages/JoinNode.tsx)
- Ablation telemetry endpoint: [advanced_router.py](file:///c:/Users/spmad/OneDrive/Desktop/HomeMesh/backend/app/modules/devices/advanced_router.py) (`/api/v1/mesh/scheduler/scores`, `/api/v1/mesh/scheduler/benchmark`)

---

## 2. Zero-Knowledge $(k, n)$ Ghost Storage over $\text{GF}(2^8)$

### Formal Algorithm Name
**Shamir / Reed–Solomon $(k, n)$ Threshold Secret Sharing with Lagrange Interpolation over $\text{GF}(2^8)$**

### Problem Solved
Full-copy replication ($n\times$ redundancy) wastes storage and leaves an unencrypted copy of every file on each participating device—meaning theft or compromise of a single laptop exposes all user data.

### Cryptographic & Algebraic Design
Operations occur in the Galois Field $\text{GF}(2^8)$ defined by the AES irreducible polynomial:

$$P(x) = x^8 + x^4 + x^3 + x + 1 \quad (\text{0x11b})$$

using primitive generator $g = \text{0x03}$ and precomputed 256-entry logarithm/antilogarithm multiplication lookup tables (`_EXP`, `_LOG`, `_MUL`).

1. **Splitting ($k$-of-$n$ Share Generation):**
   For each plaintext byte $b_i \in \text{GF}(2^8)$, $k - 1$ uniformly random coefficient bytes $c_{1,i}, \dots, c_{k-1,i}$ are sampled via `os.urandom`, forming a degree-$(k-1)$ polynomial:
   $$f_i(x) = b_i \oplus \bigoplus_{j=1}^{k-1} \left(c_{j,i} \otimes x^j\right)$$
   Evaluating $f_i(x)$ at $x \in \{1, 2, \dots, n\}$ produces $n$ independent shards distributed across devices.
2. **Information-Theoretic Security:**
   Any subset of fewer than $k$ shards is statistically indistinguishable from uniform random noise and leaks zero bits of plaintext.
3. **Fault-Tolerant Reconstruction (Lagrange Interpolation at $x = 0$):**
   Given any $k$ surviving shards $\{(x_m, Y_m)\}_{m=0}^{k-1}$, the Lagrange basis coefficients are:
   $$\lambda_m = \prod_{\substack{r=0 \\ r \ne m}}^{k-1} \frac{x_r}{x_r \oplus x_m} \quad \text{in } \text{GF}(2^8)$$
   Plaintext bytes are recovered identically as $b_i = \bigoplus_{m=0}^{k-1} (\lambda_m \otimes Y_{m,i})$ and verified against the original SHA-256 digest.

### Code Implementation
- $\text{GF}(2^8)$ arithmetic & interpolation: [ghost_crypto.py](file:///c:/Users/spmad/OneDrive/Desktop/HomeMesh/backend/app/modules/devices/ghost_crypto.py) (`split_secret_bytes`, `reconstruct_secret_bytes`)
- Persistence & device shard sync: [ghost_model.py](file:///c:/Users/spmad/OneDrive/Desktop/HomeMesh/backend/app/modules/devices/ghost_model.py), [advanced_router.py](file:///c:/Users/spmad/OneDrive/Desktop/HomeMesh/backend/app/modules/devices/advanced_router.py)
- Android & Web shard caching: [NodeService.java](file:///c:/Users/spmad/OneDrive/Desktop/HomeMesh/android-node/src/com/homemesh/node/NodeService.java), [JoinNode.tsx](file:///c:/Users/spmad/OneDrive/Desktop/HomeMesh/frontend/src/pages/JoinNode.tsx)

---

## 3. HMR-DAG — Heterogeneous Map-Reduce Directed Acyclic Graph Orchestration

### Formal Algorithm Name
**Heterogeneous Map-Reduce Directed Acyclic Graph (HMR-DAG) Execution with Merkle-Verified Reduction**

### Problem Solved
Single-node job dispatch leaves idle household CPUs and mobile devices unutilized when processing large text payloads or compute sweeps.

### Execution Stages
1. **Partition Stage:** Incoming workloads are dynamically partitioned into $M = \max(2, \min(2 \cdot |D_{\text{online}}|, 6))$ chunks.
2. **Parallel Map Stage:** Each chunk is queued as an independent `ComputeJob` (`hash_calc` or `prime_count`) distributed round-robin across MRBLS-ranked heterogeneous nodes (x86 laptops, browser WebCrypto workers, and ARM Android APK nodes).
3. **Barrier & Merkle-Verified Reduce Stage:** Once all Map jobs reach terminal status, the designated top-ranked Reduce node computes:
   - Aggregate totals (words processed / primes counted / per-node durations)
   - A cryptographic verification root:
     $$R_{\text{Merkle}} = \text{SHA-256}\left(\text{out}_1 \,\|\, \text{out}_2 \,\|\, \dots \,\|\, \text{out}_M\right)$$
   - Empirical parallel speedup factor:
     $$S_p = \frac{\sum_{m=1}^{M} T_{\text{worker}}(m)}{T_{\text{wall}}}$$

### Code Implementation
- Pipeline state & evaluation: [swarm_model.py](file:///c:/Users/spmad/OneDrive/Desktop/HomeMesh/backend/app/modules/devices/swarm_model.py), [advanced_router.py](file:///c:/Users/spmad/OneDrive/Desktop/HomeMesh/backend/app/modules/devices/advanced_router.py) (`/api/v1/mesh/swarm/run`, `/api/v1/mesh/swarm`)

---

## 4. Consumer-First Integration Mapping

| Internal System / Algorithm | User-Facing Experience (Zero Jargon) | UI Entry Point |
| :--- | :--- | :--- |
| **MRBLS Scheduler** | **Smart Auto-Select** picks the fastest, healthiest, battery-safe device automatically | [Compute.tsx](file:///c:/Users/spmad/OneDrive/Desktop/HomeMesh/frontend/src/pages/Compute.tsx) |
| **GF(2⁸) $(k, n)$ Ghost Vault** | **Private Vault Mode** toggle on file upload + one-click **Restore & Download** | [Upload.tsx](file:///c:/Users/spmad/OneDrive/Desktop/HomeMesh/frontend/src/pages/Upload.tsx), [Files.tsx](file:///c:/Users/spmad/OneDrive/Desktop/HomeMesh/frontend/src/pages/Files.tsx) |
| **HMR-DAG Pipeline** | **Turbo Multi-Device Run** executes across all connected phones & laptops in parallel | [Compute.tsx](file:///c:/Users/spmad/OneDrive/Desktop/HomeMesh/frontend/src/pages/Compute.tsx) |
| **Research & Viva Telemetry** | Full internal scores, ablation charts, and shard fault simulation | `/mesh-lab` ([MeshLab.tsx](file:///c:/Users/spmad/OneDrive/Desktop/HomeMesh/frontend/src/pages/MeshLab.tsx)) |
