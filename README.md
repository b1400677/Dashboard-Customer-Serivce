# 🎧 HSSC · Customer Service Dashboard

Bộ công cụ phân tích Contact Center / Customer Support cho công ty giả lập **Hoa Sen Support Center (HSSC)**.

> ⚠️ **Dữ liệu giả lập**. Schema áp dụng được cho bất kỳ help desk nào (Zendesk, Freshdesk, Intercom, Salesforce Service Cloud).

---

## 📦 Files

| File | Vai trò |
|------|---------|
| `dashboard_cs.html` | Dashboard với 2 SLA gauges + 4 KPI + 6 charts + hour heatmap + agent leaderboard |
| `google_apps_script_cs.gs` | API đọc từ Google Sheets |
| `customer_service_data.xlsx` | 6 sheets star schema |
| `README_CS.md` | File này |

---

## 🏢 Hoa Sen Support Center (HSSC)

| Thông tin | Giá trị |
|-----------|---------|
| Ngành | Contact Center / BPO |
| **Agents** | **20** (4 teams: Email · Chat · Phone · Social) |
| **Channels** | **5** (Email, Live Chat, Phone, Facebook, Zalo OA) |
| **Tickets** (6 tháng) | **3,500** |
| **SLA-FRT** | **83.6%** (target 90%) |
| **SLA-Resolution** | **55.2%** (target 85% — NEEDS IMPROVEMENT) |
| **CSAT** | **3.44/5** (52% satisfied) |
| **NPS** | **+19** (Average zone, target >30) |
| **FCR** | ~68% |

---

## 🎯 KPIs đặc trưng Customer Service

| KPI | Định nghĩa | Benchmark |
|-----|-----------|-----------|
| **FRT** (First Response Time) | Thời gian phản hồi tin nhắn đầu tiên | Email <2h · Chat <2min · Phone <1min |
| **SLA-FRT %** | % tickets đạt target FRT | ≥90% excellent |
| **Resolution Time** | Thời gian giải quyết hoàn toàn | Varies by channel/priority |
| **SLA-Resolution %** | % tickets đạt target resolution | ≥85% good |
| **CSAT** | Customer Satisfaction (1-5 stars) | ≥4.0 good |
| **NPS** | Net Promoter Score (-100 to +100) | >50 excellent, 0-30 avg |
| **FCR** | First Contact Resolution % | 70-80% good |
| **Ticket Deflection** | % solved by self-service (chatbot, KB) | — |

---

## 🗄️ Database Schema (Star Schema · 6 sheets)

```
dim_agents (20 agents · 4 teams)
dim_channels (5: Email/Chat/Phone/FB/Zalo với target SLA)
                 ↓
fact_tickets (3,500 rows) ← main fact
  - created_at (timestamp), channel, category (10 types)
  - priority (Low/Medium/High/Critical)
  - customer_segment (New/Regular/Premium/VIP)
  - agent assignment
  - frt_minutes, resolution_hours (actual)
  - target_frt_minutes, target_resolution_hours (per channel)
  - sla_frt_met, sla_resolution_met (boolean)
  - status (Resolved/In Progress/Pending/Escalated/Closed)
  - csat_score (1-5, optional)
  - fcr (First Contact Resolution, boolean)
  - hour_of_day, week_day (for heatmap)
                 ↓
fact_daily_volume (859 rows) — daily aggregation per channel
fact_nps_surveys (733 NPS responses · 0-10 scale)
summary_by_agent (20 rows) — pre-aggregated
```

### 10 Ticket Categories
- **E-commerce**: Order & Delivery, Payment & Refund, Product Info & Warranty
- **SaaS**: Account & Login, Technical Issue, Billing
- **Banking**: Card & Banking, Transaction Issue
- **General**: Complaint / Feedback, Other

### 5 Channels với Target SLA
| Channel | Type | Target FRT | Target Resolution |
|---------|------|-----------|-------------------|
| Email | Async | 120 min | 24h |
| Live Chat | Sync | 2 min | 1h |
| Phone | Sync | 1 min | 30min |
| Facebook | Async | 30 min | 12h |
| Zalo OA | Async | 30 min | 8h |

---

## 🚀 Cách dùng

**Option 1 (standalone)**: Mở `dashboard_cs.html` → chạy ngay.

**Option 2 (Google Sheets sync)**:
1. Upload `customer_service_data.xlsx` → Google Sheets → Save as Google Sheets
2. Extensions → Apps Script → paste `google_apps_script_cs.gs`
3. Deploy → Web app → Access "Anyone"
4. Dán URL vào dashboard

### 🌟 Apps Script đặc biệt
- **Auto-compute SLA compliance** từ FRT/resolution actual vs target
- **Auto-derive month** từ created_at timestamp
- `auditUnderperformingAgents()` — flag agents CSAT < 3.5 hoặc SLA FRT < 80% → directly actionable cho coaching
- `analyzePeakHours()` — ASCII bar chart cho peak hour analysis → staffing decisions

---

## 📊 Dashboard — đặc trưng Contact Center

### 🎯 2 SLA Gauge Hero (Circular Gauges)
**Signature visual**: 2 vòng tròn gauge (SVG) hiển thị:
- **First Response Time SLA%** với màu theo target (≥90% xanh / ≥75% vàng / <75% đỏ)
- **Resolution SLA%** với màu tương tự

Mỗi gauge kèm:
- Tiêu đề + mô tả
- Stats: x/y tickets · Target · Avg FRT/Resolution

### 4 Mini KPIs
1. **CSAT Score** (với star rating ★★★★☆ hiển thị trực quan)
2. **NPS** (với label Excellent/Great/Average/Poor · Promoters/Detractors breakdown)
3. **FCR %** (First Contact Resolution)
4. **Avg FRT · Resolution** times

### 6 Charts

1. **Volume + SLA theo ngày** (bar + line) — xem peak days, SLA stability
2. **Channel mix** (doughnut) — ticket distribution 5 channels
3. **Top categories** (horizontal bars + avg CSAT line) — category nào volume cao + CSAT thấp = priority fix
4. **CSAT + NPS combined** (bar chart) — 5 mức CSAT + 3 nhóm NPS (Detractor/Passive/Promoter)
5. **🔥 Hour × Day Heatmap** — **Signature visual**: 7 days × 24 hours grid, background intensity theo volume, identify peak hours cho scheduling
6. **Agent Leaderboard** — top agents theo CSAT với rank (1/2/3 colored medals), CSAT bar, SLA/FCR inline

### 5 Filters
Channel · Team · Priority · Category type · Period

---

## 🎯 Use cases thực tế

### 1. Daily Standup
- 2 SLA gauges → at a glance, có vấn đề gì không?
- SLA Resolution 55% << target 85% → alert
- Filter "last1" (tháng gần nhất) → current state

### 2. Weekly Team Review
- `auditUnderperformingAgents()` → list agents cần coaching
- Agent leaderboard → top performers → celebrate
- Category chart: "Payment & Refund" CSAT thấp → training module needed

### 3. Staffing Decisions (Peak Hour Analysis)
- **Hour heatmap** → see peak: thường 10-11h, 14-16h
- Night shift (22-6h) volume thấp → 1 agent đủ
- Saturday/Sunday pattern khác weekday → adjust schedule

### 4. SLA Management
- Resolution SLA 55% thấp → root cause:
  - Categories nào SLA bad nhất? → specific training
  - Channels nào bad? → process optimization (VD: Email template library)
  - Agents nào bad? → coaching

### 5. Customer Experience Improvement
- NPS +19 (Average) → target +30
- Promoters 40% vs Detractors 22% → chuyển Passives (38%) thành Promoters
- CSAT 3.44 → target 4.0
- "1 star" reviews → listen & fix root cause

### 6. Channel Strategy
- Channel mix: nếu Email 40% nhưng Chat SLA tốt hơn → push customers sang Chat
- Zalo OA tăng → invest thêm resource

---

## 📈 Benchmarks Contact Center VN

| Metric | World-class | VN Typical | HSSC |
|--------|-------------|-----------|------|
| SLA FRT | ≥95% | 80-90% | **83.6%** ⚠ |
| SLA Resolution | ≥90% | 70-85% | **55.2%** ✗ |
| CSAT | ≥4.5/5 | 3.8-4.3 | **3.44** ✗ |
| NPS | >70 | 20-50 | **+19** ⚠ |
| FCR | >75% | 60-70% | **~68%** ✓ |
| Ticket per agent/day | 25-40 | 15-25 | — |
| Abandonment rate (phone) | <5% | 8-15% | — |
| AHT (Average Handle Time) | 5-8 min | 8-12 min | — |

---

## ⚠️ Tích hợp thực tế

### Với Help Desk platforms
**Zendesk / Freshdesk / Intercom / Salesforce Service Cloud**:
1. Export tickets CSV → Google Sheets (native integration)
2. Hoặc API via Apps Script `UrlFetchApp` → sync real-time
3. Webhook khi ticket change → append to Sheet

### VN platforms
- **Zalo OA** → API chính thức của Zalo
- **Facebook Page** → Messenger Platform API
- **Viettel Call Center / Mitel** → CSV export

### Real-time considerations
- Dashboard hiện show 6 tháng — với data thật có thể filter down
- Active tickets cần refresh cao hơn (every 5-15 min)
- NPS survey thường trigger sau resolution qua email

---

**Tóm lại**: Dashboard Customer Service đầy đủ với 2 SLA circular gauges (signature), CSAT star rating inline, **hour × day heatmap** cho staffing, agent leaderboard, NPS tracking, category volume × CSAT combo. Data realistic VN contact center (SLA FRT 84%, CSAT 3.44, NPS +19 - đang cần cải thiện ở Resolution SLA và CSAT). Apps Script có `auditUnderperformingAgents` + `analyzePeakHours` directly actionable cho CS manager.
