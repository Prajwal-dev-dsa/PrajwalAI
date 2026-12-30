// Interactive architecture, workflow, and section layout configurations
// for the seven main projects and WarmBridge hackathon experience.
// Personal/project facts are sourced from canonical public-profile.json;
// this module defines only verified node explanations and visual diagram structure.

export const PROJECT_DETAIL_CONFIGS = {
  cortexai: {
    caseEyebrow: "01 / CASE STUDY • AUG – SEP 2026 • PERSONAL PROJECT",
    headlineLead: "CortexAI Microservices &",
    headlineAccent: "Multi-Agent Architecture",
    assistantPrompt: "Have a technical question about CortexAI's LangGraph routing or Qdrant RAG?",
    assistantQuery: "Explain CortexAI's four Node.js microservices, eight AI agents, and Qdrant RAG architecture.",
    topologyEyebrow: "02 / SYSTEM TOPOLOGY",
    topologyTitle: "Interactive System Architecture",
    topologySubtitle: "Select any node to inspect its role, responsibilities, and connections.",
    topologyHint: "Click or tap a node to inspect",
    inspectorMetaLabel: "CONNECTED RELATIONSHIPS",
    defaultNodeId: "gateway",
    rows: [
      {
        type: "stack",
        nodes: [
          {
            id: "client",
            tag: "01 // CLIENT LAYER",
            label: "React + Redux Toolkit + Monaco Editor",
            eyebrow: "SELECTED NODE // CLIENT LAYER",
            title: "React, Redux Toolkit & Monaco Client",
            description:
              "Single-page frontend built with React, Redux Toolkit, and Vite. Includes light and dark theme support, voice input, backend wake-up handling, and a coding artifact panel with live HTML/CSS/JavaScript preview powered by Monaco Editor.",
            meta: "Authenticates with Firebase Authentication -> Sends requests to Express.js API Gateway",
          },
        ],
      },
      { type: "arrow" },
      {
        type: "stack",
        nodes: [
          {
            id: "gateway",
            tag: "02 // SINGLE ENTRYPOINT",
            label: "Express.js API Gateway",
            tone: "teal",
            eyebrow: "SELECTED NODE // API GATEWAY",
            title: "Express.js API Gateway",
            description:
              "Routes incoming client requests from the React/Redux frontend across four independently deployable Node.js microservices (Auth, Chat, Agent, Billing) while verifying Firebase Authentication tokens server-side and enforcing Upstash Redis rate limiting.",
            meta: "Receives from React Client -> Routes to Auth, Chat, Agent, Billing",
          },
        ],
      },
      { type: "arrow" },
      {
        type: "grid-4",
        nodes: [
          {
            id: "auth",
            tag: "SERVICE",
            label: "Auth",
            eyebrow: "SELECTED NODE // AUTH SERVICE",
            title: "Auth Microservice",
            description:
              "Verifies Firebase Authentication identities server-side and manages user session state for protected platform endpoints.",
            meta: "API Gateway -> Auth Service -> Firebase Authentication & MongoDB",
          },
          {
            id: "chat",
            tag: "SERVICE",
            label: "Chat",
            eyebrow: "SELECTED NODE // CHAT SERVICE",
            title: "Chat Microservice",
            description:
              "Handles chat sessions, multi-turn conversation history, and Cloudinary-backed persistent file attachments across user threads.",
            meta: "API Gateway -> Chat Service -> Upstash Redis, MongoDB & Cloudinary",
          },
          {
            id: "agent",
            tag: "SERVICE",
            label: "Agent (8)",
            tone: "warm",
            eyebrow: "SELECTED NODE // AGENT ORCHESTRATION SERVICE",
            title: "Agent Microservice (8 Specialized Agents)",
            description:
              "Runs the central agent router powered by LangChain and LangGraph to dispatch Chat, Search, Coding, Image, PDF, PPT, PDF-RAG, and Image Analyzer workflows across Groq, DeepSeek via OpenRouter, and Google Gemini.",
            meta: "API Gateway -> Agent Service -> LangGraph, Groq, DeepSeek, Gemini, Tavily & Qdrant",
          },
          {
            id: "billing",
            tag: "SERVICE",
            label: "Billing",
            eyebrow: "SELECTED NODE // BILLING SERVICE",
            title: "Billing Microservice",
            description:
              "Manages credit-based billing across Free, Go, Pro, and Enterprise tiers alongside Razorpay payment integration.",
            meta: "API Gateway -> Billing Service -> Razorpay & MongoDB",
          },
        ],
      },
      {
        type: "grid-3",
        nodes: [
          {
            id: "qdrant",
            tag: "VECTOR DB",
            label: "Qdrant RAG",
            eyebrow: "SELECTED NODE // VECTOR SEARCH",
            title: "Qdrant Vector Database (PDF-RAG)",
            description:
              "Stores document chunks and embeddings to support grounded retrieval-augmented generation (PDF-RAG) question answering over uploaded PDFs.",
            meta: "PDF-RAG Agent -> Chunking & Embeddings -> Qdrant Vector Search",
          },
          {
            id: "redis",
            tag: "CACHE & MEMORY",
            label: "Upstash Redis",
            eyebrow: "SELECTED NODE // CACHE & MEMORY",
            title: "Upstash Redis Store",
            description:
              "Provides low-latency storage for conversation memory, session state, API rate limiting, and response caching.",
            meta: "API Gateway & Chat Service <-> Upstash Redis",
          },
          {
            id: "mongodb",
            tag: "PRIMARY DB",
            label: "MongoDB",
            eyebrow: "SELECTED NODE // PRIMARY DATABASE",
            title: "MongoDB + Mongoose Persistence",
            description:
              "Primary document store for user profiles, persistent conversations, agent outputs, and credit-tier billing records.",
            meta: "Auth, Chat & Billing Services -> MongoDB (Mongoose)",
          },
        ],
      },
    ],
    bottomMode: "cortexai",
  },

  saarthi: {
    caseEyebrow: "01 / CASE STUDY • MAY – JUNE 2026 • VEHICLE BOOKING",
    headlineLead: "Saarthi Mobility &",
    headlineAccent: "Real-Time Dispatch Architecture",
    assistantPrompt: "Ask about Saarthi's 7-step Partner KYC, Socket.IO tracking, or 80/20 earnings split.",
    assistantQuery: "Explain Saarthi's 7-step partner onboarding, Socket.IO tracking, and 80/20 Razorpay split.",
    topologyEyebrow: "02 / SYSTEM TOPOLOGY",
    topologyTitle: "Interactive System Architecture",
    topologySubtitle: "Select any documented component to inspect its role, technologies, and data flow.",
    topologyHint: "Click or tap a node to inspect",
    inspectorMetaLabel: "CONNECTED RELATIONSHIPS",
    defaultNodeId: "app_core",
    rows: [
      {
        type: "grid-3",
        nodes: [
          {
            id: "role_user",
            tag: "ROLE 01",
            label: "User Portal",
            eyebrow: "SELECTED NODE // USER WORKFLOW",
            title: "Rider / User Portal",
            description:
              "Supports Google OAuth and manual signup with mandatory email OTP verification, real-time map search, ride booking with nearby matching within 10 km, pickup/drop OTP confirmation, and Cash or Razorpay payments.",
            meta: "User Portal -> Next.js Core -> Ride Match, Socket.IO & Razorpay",
          },
          {
            id: "role_partner",
            tag: "ROLE 02",
            label: "Partner Portal",
            eyebrow: "SELECTED NODE // PARTNER WORKFLOW",
            title: "Partner / Driver Portal",
            description:
              "Guides drivers through a seven-step onboarding and verification workflow, ride acceptance/rejection within 10 km of pickup, two-stage OTP verification, and an 80% Partner earnings share.",
            meta: "Partner Portal -> 7-Step Onboarding & Video KYC -> Ride Acceptance",
          },
          {
            id: "role_admin",
            tag: "ROLE 03",
            label: "Admin (Recharts)",
            eyebrow: "SELECTED NODE // ADMIN WORKFLOW",
            title: "Admin Analytics & Review Console",
            description:
              "Reviews submitted partner vehicle documents, bank details, and pricing tiers before activation, while tracking platform operations and earnings splits through a Recharts analytics dashboard.",
            meta: "Admin Console -> Recharts Analytics -> Partner Approval & Operations",
          },
        ],
      },
      { type: "arrow" },
      {
        type: "stack",
        nodes: [
          {
            id: "app_core",
            tag: "02 // APPLICATION CORE",
            label: "Next.js + TypeScript + NextAuth + Redux Toolkit",
            tone: "teal",
            eyebrow: "SELECTED NODE // APPLICATION CORE",
            title: "Next.js + TypeScript Core",
            description:
              "Powers User, Partner, and Admin interfaces with NextAuth (Google OAuth + manual registration with mandatory Nodemailer email OTP), Redux Toolkit state management, and Framer Motion light/dark UI animations.",
            meta: "Role Portals -> Next.js App -> PostgreSQL (Prisma), Socket.IO & Razorpay",
          },
        ],
      },
      { type: "arrow" },
      {
        type: "grid-3",
        nodes: [
          {
            id: "socket",
            tag: "REAL-TIME",
            label: "Socket.IO",
            eyebrow: "SELECTED NODE // REAL-TIME ENGINE",
            title: "Socket.IO Dispatch & Live Tracking",
            description:
              "Coordinates live pickup matching within 10 km, real-time ride-location tracking, and instant in-ride chat and call signaling between User and Partner.",
            meta: "User & Partner Portals <-> Socket.IO Real-Time Events",
          },
          {
            id: "webrtc",
            tag: "VIDEO KYC",
            label: "ZegoCloud / WebRTC",
            tone: "warm",
            eyebrow: "SELECTED NODE // VIDEO VERIFICATION",
            title: "ZegoCloud & WebRTC Live Video KYC",
            description:
              "Powers live video KYC sessions during the seven-step Partner verification process alongside vehicle document, image, pricing, and bank-detail checks.",
            meta: "Partner Verification -> ZegoCloud / WebRTC -> Admin KYC Approval",
          },
          {
            id: "gemini",
            tag: "AI SUGGESTIONS",
            label: "Google Gemini API",
            eyebrow: "SELECTED NODE // AI CHAT ASSISTANCE",
            title: "Google Gemini Chat Suggestions",
            description:
              "Generates contextual AI-powered reply suggestions inside real-time ride chats using the Google Gemini API.",
            meta: "In-Ride Chat -> Google Gemini API -> Suggested Replies",
          },
        ],
      },
      {
        type: "grid-3",
        nodes: [
          {
            id: "postgres",
            tag: "DATABASE",
            label: "PostgreSQL + Prisma",
            eyebrow: "SELECTED NODE // RELATIONAL DATA",
            title: "PostgreSQL (Supabase) + Prisma ORM",
            description:
              "Stores relational models for riders, seven-step partner verification state, ride bookings, pickup/drop OTP checks, and ledger splits.",
            meta: "Next.js Core <-> Prisma ORM -> PostgreSQL (Supabase)",
          },
          {
            id: "razorpay",
            tag: "PAYMENTS",
            label: "Razorpay (80/20)",
            eyebrow: "SELECTED NODE // PAYMENT & SPLIT",
            title: "Razorpay Online Payments & 80/20 Split",
            description:
              "Processes online ride payments via Razorpay alongside cash support, enforcing an 80% Partner / 20% Admin earnings distribution.",
            meta: "Checkout -> Razorpay / Cash -> 80% Partner / 20% Admin Split",
          },
          {
            id: "cloudinary",
            tag: "MEDIA & OTP",
            label: "Cloudinary & Mail",
            eyebrow: "SELECTED NODE // MEDIA & EMAIL OTP",
            title: "Cloudinary Storage & Nodemailer OTP",
            description:
              "Stores vehicle images and partner verification documents on Cloudinary while Nodemailer delivers mandatory email OTP verification codes.",
            meta: "Auth & Partner Docs -> Nodemailer OTP & Cloudinary Assets",
          },
        ],
      },
    ],
    bottomMode: "two-cards",
    bottomCards: [
      {
        eyebrow: "03 / PARTNER ONBOARDING",
        title: "Seven-Step Partner Verification",
        items: [
          { label: "Identity & OTP", text: "Google OAuth or manual signup with mandatory Nodemailer email OTP verification." },
          { label: "Vehicle & Documents", text: "Vehicle details, document uploads, and Cloudinary vehicle image and pricing verification." },
          { label: "Live Video KYC", text: "Real-time partner video verification powered by ZegoCloud and WebRTC." },
          { label: "Bank & Admin Review", text: "Bank details submission and final Admin verification before accepting rides." },
        ],
      },
      {
        eyebrow: "04 / RIDE & SETTLEMENT FLOW",
        title: "Booking, Tracking & 80/20 Split",
        items: [
          { label: "10 km Matching", text: "Real-time map search matches Partners within 10 km of pickup with accept/reject workflow." },
          { label: "Live Comms", text: "Socket.IO live-location tracking, voice calls, real-time chat, and Google Gemini reply suggestions." },
          { label: "Two-Stage OTP", text: "Separate pickup and drop OTP verification ensures verified ride completion." },
          { label: "Payments & Split", text: "Cash and Razorpay online payments with an 80% Partner / 20% Admin earnings split." },
        ],
      },
    ],
  },

  zestro: {
    caseEyebrow: "01 / CASE STUDY • QUICK-COMMERCE GROCERY PLATFORM",
    headlineLead: "Zestro Grocery Delivery &",
    headlineAccent: "Real-Time Operations Architecture",
    assistantPrompt: "Ask about Zestro's Stripe checkout, Leaflet maps, or Socket.IO order updates.",
    assistantQuery: "Explain Zestro's Customer, Admin, and Delivery Partner workflows, Stripe/COD checkout, and Leaflet geo features.",
    topologyEyebrow: "02 / SYSTEM TOPOLOGY",
    topologyTitle: "Interactive System Architecture",
    topologySubtitle: "Select any documented component to inspect its role, technologies, and workflow connections.",
    topologyHint: "Click or tap a node to inspect",
    inspectorMetaLabel: "CONNECTED RELATIONSHIPS",
    defaultNodeId: "core",
    rows: [
      {
        type: "grid-3",
        nodes: [
          {
            id: "customer",
            tag: "ROLE 01",
            label: "Customer Store",
            eyebrow: "SELECTED NODE // CUSTOMER EXPERIENCE",
            title: "Customer Grocery Storefront",
            description:
              "Provides category-based grocery browsing, Redux Toolkit cart management, Leaflet location-based address auto-fill, Stripe or Cash on Delivery checkout, and live order tracking.",
            meta: "Customer Store -> Next.js Core -> Stripe/COD & Order Lifecycle",
          },
          {
            id: "admin",
            tag: "ROLE 02",
            label: "Admin (Recharts)",
            eyebrow: "SELECTED NODE // ADMIN OPERATIONS",
            title: "Real-Time Admin & Analytics Panel",
            description:
              "Monitors incoming grocery orders via live notifications, oversees catalog and delivery coordination, and visualizes store metrics through Recharts analytics dashboards.",
            meta: "Admin Panel -> Socket.IO Notifications & Recharts Dashboards",
          },
          {
            id: "delivery",
            tag: "ROLE 03",
            label: "Delivery Partner",
            eyebrow: "SELECTED NODE // DELIVERY COORDINATION",
            title: "Delivery Partner Workflow",
            description:
              "Coordinates grocery fulfillment with live location tracking, real-time customer/admin communication, and OTP-based delivery verification at handover.",
            meta: "Delivery Partner -> Leaflet Tracking, Socket.IO & OTP Handover",
          },
        ],
      },
      { type: "arrow" },
      {
        type: "stack",
        nodes: [
          {
            id: "core",
            tag: "02 // APPLICATION CORE",
            label: "Next.js 16 + TypeScript + NextAuth + Redux Toolkit",
            tone: "teal",
            eyebrow: "SELECTED NODE // APPLICATION CORE",
            title: "Next.js 16 + TypeScript Core",
            description:
              "Drives the Customer storefront, real-time Admin panel, and Delivery Partner workflows with NextAuth + bcryptjs authentication and Redux Toolkit cart and order state management.",
            meta: "Role Interfaces -> Next.js 16 Core -> MongoDB, Stripe & Socket.IO",
          },
        ],
      },
      { type: "arrow" },
      {
        type: "grid-3",
        nodes: [
          {
            id: "leaflet",
            tag: "MAPS & GEO",
            label: "Leaflet",
            eyebrow: "SELECTED NODE // MAPS & GEO",
            title: "Leaflet Address Auto-Fill & Live Maps",
            description:
              "Powers location-based address auto-fill during checkout and renders live delivery location tracking for active grocery orders.",
            meta: "Checkout & Delivery -> Leaflet Maps -> Customer & Partner Views",
          },
          {
            id: "socket",
            tag: "REAL-TIME",
            label: "Socket.IO",
            eyebrow: "SELECTED NODE // REAL-TIME COMMUNICATIONS",
            title: "Socket.IO Order Updates & Chat",
            description:
              "Delivers instant order notifications to the Admin panel alongside real-time communication and location updates across active deliveries.",
            meta: "Next.js Core <-> Socket.IO Live Order & Chat Channels",
          },
          {
            id: "gemini",
            tag: "AI SUGGESTIONS",
            label: "Google Gemini API",
            tone: "warm",
            eyebrow: "SELECTED NODE // AI CHAT ASSISTANCE",
            title: "Google Gemini Chat Suggestions",
            description:
              "Provides AI-powered reply suggestions inside real-time order communication using the Google Gemini API.",
            meta: "Real-Time Chat -> Google Gemini API -> Suggested Replies",
          },
        ],
      },
      {
        type: "grid-3",
        nodes: [
          {
            id: "mongodb",
            tag: "DATABASE",
            label: "MongoDB + Mongoose",
            eyebrow: "SELECTED NODE // DATABASE",
            title: "MongoDB + Mongoose Persistence",
            description:
              "Stores product categories, user accounts, order lifecycles, analytics records, and OTP delivery confirmation state via Mongoose.",
            meta: "Next.js 16 Core <-> Mongoose -> MongoDB",
          },
          {
            id: "stripe",
            tag: "PAYMENTS",
            label: "Stripe & COD",
            eyebrow: "SELECTED NODE // CHECKOUT OPTIONS",
            title: "Stripe Online Checkout & Cash on Delivery",
            description:
              "Supports both Stripe card payments and Cash on Delivery checkout within the complete grocery-ordering lifecycle.",
            meta: "Cart Checkout -> Stripe / Cash on Delivery -> Order Confirmation",
          },
          {
            id: "media",
            tag: "MEDIA & EMAIL",
            label: "Cloudinary & Mail",
            eyebrow: "SELECTED NODE // MEDIA & NOTIFICATIONS",
            title: "Cloudinary Media & Nodemailer",
            description:
              "Hosts category and grocery item imagery on Cloudinary while Nodemailer handles transactional email delivery.",
            meta: "Catalog Assets -> Cloudinary | Transactional Alerts -> Nodemailer",
          },
        ],
      },
    ],
    bottomMode: "two-cards",
    bottomCards: [
      {
        eyebrow: "03 / GROCERY SHOPPING LIFECYCLE",
        title: "Browsing, Geo Auto-Fill & Checkout",
        items: [
          { label: "Catalog & Cart", text: "Category-based product browsing paired with Redux Toolkit cart management." },
          { label: "Leaflet Maps", text: "Location-based address auto-fill and live delivery location tracking." },
          { label: "Flexible Payments", text: "Supports both Stripe online checkout and Cash on Delivery (COD)." },
          { label: "Auth & Media", text: "NextAuth + bcryptjs security, Cloudinary product imagery, and Nodemailer notifications." },
        ],
      },
      {
        eyebrow: "04 / REAL-TIME & ANALYTICS",
        title: "Live Operations & OTP Verification",
        items: [
          { label: "Admin Panel", text: "Real-time order notifications and Recharts analytics dashboards for store operations." },
          { label: "Socket.IO Comms", text: "Live order status updates, location tracking, and customer-delivery chat." },
          { label: "Gemini Suggestions", text: "AI-powered chat reply suggestions using the Google Gemini API." },
          { label: "OTP Handover", text: "OTP-based delivery verification confirms accurate order completion." },
        ],
      },
    ],
  },

  "ai-virtual-assistant": {
    caseEyebrow: "01 / PERSONALIZED AI PRODUCTIVITY TOOL",
    headlineLead: "AI Virtual Assistant &",
    headlineAccent: "Voice-Command Workflow",
    assistantPrompt: "Ask Prajwal AI how voice commands, Gemini queries, and Cloudinary avatar personalization work together.",
    assistantQuery: "Explain AI Virtual Assistant's voice/text commands, customization, and MERN + Gemini setup.",
    topologyEyebrow: "02 / INTERACTIVE WORKFLOW",
    topologyTitle: "Voice, Command & Personalization Flow",
    topologySubtitle: "Select any stage to inspect how user input is personalized, routed, and executed.",
    topologyHint: "Click or tap a stage to inspect",
    inspectorMetaLabel: "DOCUMENTED DETAILS",
    defaultNodeId: "input",
    rows: [
      {
        type: "stack",
        nodes: [
          {
            id: "input",
            tag: "01 // VOICE & TEXT INPUT",
            label: "React.js + Tailwind CSS Interface",
            eyebrow: "STAGE 01 // VOICE & TEXT INPUT",
            title: "Voice & Text Command Interface",
            description:
              "Built with React.js, Tailwind CSS, and Lucide React icons so users can interact using either spoken voice commands or typed text prompts.",
            meta: "Supports both general AI queries and quick application launching.",
          },
        ],
      },
      { type: "arrow" },
      {
        type: "stack",
        nodes: [
          {
            id: "auth_pers",
            tag: "02 // AUTH & PERSONALIZATION",
            label: "JWT + bcrypt + Custom Name & Cloudinary Avatar",
            eyebrow: "STAGE 02 // AUTH & PERSONALIZATION",
            title: "Authenticated Custom Assistant Profile",
            description:
              "Secures user sessions with JWT authentication and bcrypt password hashing, storing each user's custom assistant name alongside preset or user-uploaded avatars hosted on Cloudinary.",
            meta: "React Client -> JWT Auth -> Personalized Assistant Profile in MongoDB",
          },
        ],
      },
      { type: "arrow" },
      {
        type: "grid-2",
        nodes: [
          {
            id: "apps",
            tag: "03A // PRODUCTIVITY",
            label: "Open Frequent Apps",
            eyebrow: "STAGE 03A // PRODUCTIVITY COMMANDS",
            title: "Quick Application Launcher",
            description:
              "Interprets voice or text productivity shortcuts to open frequently used web applications directly from the assistant workflow.",
            meta: "Voice/Text Command -> Productivity Action Trigger",
          },
          {
            id: "gemini",
            tag: "03B // AI QUERIES",
            label: "Google Gemini API",
            tone: "warm",
            eyebrow: "STAGE 03B // GENERAL AI QUERIES",
            title: "Google Gemini Query Engine",
            description:
              "Routes general conversational questions and assistance prompts to the Google Gemini API from the Express backend and returns structured responses.",
            meta: "User Prompt -> Express.js API -> Google Gemini API",
          },
        ],
      },
      { type: "arrow" },
      {
        type: "stack",
        nodes: [
          {
            id: "backend",
            tag: "04 // BACKEND & PERSISTENCE",
            label: "Node.js + Express.js + MongoDB",
            eyebrow: "STAGE 04 // BACKEND & PERSISTENCE",
            title: "MERN Backend & Persistence",
            description:
              "Coordinates JWT auth middleware, bcrypt credentials, assistant configuration in MongoDB, Cloudinary media uploads, and Gemini API orchestration.",
            meta: "Node.js + Express.js <-> MongoDB, Cloudinary & Google Gemini API",
          },
        ],
      },
    ],
    bottomMode: "features-and-stack",
    accentTechs: ["Google Gemini API"],
  },

  "youtube-clone": {
    caseEyebrow: "01 / FULL-STACK MERN VIDEO PLATFORM • PERSONAL PROJECT",
    headlineLead: "YouTube Clone &",
    headlineAccent: "Creator Studio Experience",
    assistantPrompt: "Ask Prajwal AI about this MERN video platform's Google GenAI search, Studio analytics, or Redis caching.",
    assistantQuery: "Explain YouTube Clone's viewer feed, Creator Studio analytics, Redis caching, and Google GenAI search.",
    topologyEyebrow: "02 / PLATFORM MODULES",
    topologyTitle: "Interactive Feature & Stack Map",
    topologySubtitle: "Select a module to inspect its documented capabilities and underlying technologies.",
    topologyHint: "Click or tap a module to inspect",
    inspectorMetaLabel: "MODULES & STACK",
    defaultNodeId: "viewer",
    rows: [
      {
        type: "grid-2",
        nodes: [
          {
            id: "viewer",
            tag: "01 // VIEWER FEED",
            label: "Videos, Shorts & Feeds",
            eyebrow: "01 // VIEWER FEED",
            title: "Videos, Shorts & Personalized Feeds",
            description:
              "Supports Videos, Shorts, Community Posts, and Playlists alongside Like, Dislike, Comment, Download, Save, Watch Later, History, and a dedicated Subscriptions page.",
            meta: "React.js, Tailwind CSS, Zustand, Framer Motion, Cloudinary",
          },
          {
            id: "ai_search",
            tag: "02 // AI DISCOVERY",
            label: "Google GenAI Search",
            tone: "warm",
            eyebrow: "02 // AI DISCOVERY",
            title: "AI-Powered Video & Voice Discovery",
            description:
              "Combines Google GenAI-powered search with text, voice, and category-based filtering across responsive desktop, tablet, and mobile layouts.",
            meta: "Google GenAI, Text & Voice Search, Category Filters",
          },
          {
            id: "studio",
            tag: "03 // CREATOR STUDIO",
            label: "Studio & Recharts Analytics",
            eyebrow: "03 // CREATOR STUDIO",
            title: "Channel Customization & Creator Studio",
            description:
              "Enables channel creation and customization, video/Shorts management, and interactive Recharts analytics and revenue insights dashboards.",
            meta: "Recharts Analytics, Content Management, Channel Subscriptions",
          },
          {
            id: "auth_cache",
            tag: "04 // AUTH & CACHING",
            label: "Firebase, JWT & Upstash Redis",
            eyebrow: "04 // AUTH, SECURITY & CACHING",
            title: "Auth, Security & Upstash Redis Layer",
            description:
              "Pairs email and Google OAuth authentication (Firebase Authentication, JWT, bcryptjs) with Helmet/CORS API protections, MongoDB/Mongoose persistence, and Upstash Redis caching.",
            meta: "Firebase Authentication, JWT, bcryptjs, Helmet, CORS, Upstash Redis, MongoDB",
          },
        ],
      },
    ],
    bottomMode: "features-and-stack",
    accentTechs: ["Google GenAI"],
  },

  pixelshop: {
    caseEyebrow: "01 / FULL-STACK CRUD SHOPPING APPLICATION",
    headlineLead: "PixelShop PERN Stack &",
    headlineAccent: "Arcjet-Protected CRUD",
    assistantPrompt: "Ask Prajwal AI about PixelShop's NeonDB PostgreSQL schema or Arcjet bot protection.",
    assistantQuery: "Explain PixelShop's PERN stack CRUD workflows, NeonDB PostgreSQL, DaisyUI, and Arcjet protection.",
    topologyEyebrow: "02 / REQUEST PIPELINE",
    topologyTitle: "PERN CRUD & Arcjet Protection Flow",
    topologySubtitle: "Select any layer to inspect how product operations are validated and persisted.",
    topologyHint: "Click or tap a stage to inspect",
    inspectorMetaLabel: "DOCUMENTED ROLE",
    defaultNodeId: "ui",
    rows: [
      {
        type: "stack",
        nodes: [
          {
            id: "ui",
            tag: "01 // RESPONSIVE UI",
            label: "React.js + Tailwind CSS + DaisyUI Themes",
            eyebrow: "01 // RESPONSIVE UI",
            title: "React.js & DaisyUI Interface",
            description:
              "Provides a responsive product catalog interface with DaisyUI theme support for adding, viewing, updating, and deleting products across mobile and desktop screens.",
            meta: "React.js, Tailwind CSS, DaisyUI",
          },
        ],
      },
      { type: "arrow" },
      {
        type: "stack",
        nodes: [
          {
            id: "arcjet",
            tag: "02 // SECURITY GATE",
            label: "Arcjet Rate Limiting & Bot Detection",
            tone: "warm",
            eyebrow: "02 // SECURITY GATE",
            title: "Arcjet Protection Layer",
            description:
              "Enforces request rate limiting and automated bot detection ahead of product mutation and query endpoints for secure application behavior.",
            meta: "Arcjet Security Middleware -> Express.js API",
          },
        ],
      },
      { type: "arrow" },
      {
        type: "stack",
        nodes: [
          {
            id: "pern_db",
            tag: "03 // REST API & DATABASE",
            label: "Express.js + PostgreSQL (NeonDB)",
            eyebrow: "03 // REST API & DATABASE",
            title: "Node.js / Express.js & NeonDB PostgreSQL",
            description:
              "Handles full product CRUD endpoints in Node.js and Express.js, reading and writing structured product records in serverless PostgreSQL hosted on NeonDB.",
            meta: "Node.js, Express.js <-> PostgreSQL (NeonDB)",
          },
        ],
      },
    ],
    bottomMode: "features-and-stack",
    accentTechs: ["Arcjet"],
  },

  quicknotes: {
    caseEyebrow: "01 / FAST & MINIMAL NOTE-TAKING WEB APP",
    headlineLead: "QuickNotes MERN &",
    headlineAccent: "Rate-Limited Workflow",
    assistantPrompt: "Ask Prajwal AI how QuickNotes keeps note-taking fast and protected with Upstash Redis.",
    assistantQuery: "Explain QuickNotes' MERN stack architecture, DaisyUI interface, and Upstash Redis rate limiting.",
    topologyEyebrow: "02 / WORKFLOW STRUCTURE",
    topologyTitle: "Note-Taking & Rate-Limiting Flow",
    topologySubtitle: "Select any layer to inspect its role in the QuickNotes application.",
    topologyHint: "Click or tap a stage to inspect",
    inspectorMetaLabel: "DOCUMENTED ROLE",
    defaultNodeId: "client",
    rows: [
      {
        type: "stack",
        nodes: [
          {
            id: "client",
            tag: "01 // MINIMAL CLIENT",
            label: "React.js + Tailwind CSS + DaisyUI",
            eyebrow: "01 // MINIMAL CLIENT",
            title: "Clean & Responsive Note UI",
            description:
              "Built with React.js, Tailwind CSS, and DaisyUI to keep creating, reading, and managing notes fast and distraction-free on any device.",
            meta: "React.js, Tailwind CSS, DaisyUI",
          },
        ],
      },
      { type: "arrow" },
      {
        type: "stack",
        nodes: [
          {
            id: "rate_limit",
            tag: "02 // OVERLOAD PROTECTION",
            label: "Upstash Redis Rate Limiting",
            tone: "warm",
            eyebrow: "02 // OVERLOAD PROTECTION",
            title: "Upstash Redis Rate Limiter",
            description:
              "Applies Upstash Redis-backed rate limiting on API requests to help prevent server overload and keep note operations responsive.",
            meta: "Incoming Requests -> Upstash Redis Rate Check -> Express.js API",
          },
        ],
      },
      { type: "arrow" },
      {
        type: "stack",
        nodes: [
          {
            id: "api_db",
            tag: "03 // API & STORAGE",
            label: "Node.js + Express.js + MongoDB (Mongoose)",
            eyebrow: "03 // API & STORAGE",
            title: "Express.js REST API & MongoDB",
            description:
              "Persists notes in MongoDB via Mongoose schemas and serves clean endpoints through Node.js and Express.js.",
            meta: "Node.js, Express.js <-> Mongoose -> MongoDB",
          },
        ],
      },
    ],
    bottomMode: "features-and-stack",
    accentTechs: ["Upstash Redis"],
  },
};

export const WARMBRIDGE_CONFIG = {
  stages: [
    {
      id: "stage1",
      code: "STAGE 01",
      shortTitle: "Donor Pledge",
      subtitle: "Pledge to eligible centre",
      eyebrow: "STAGE 01 // DONOR PLEDGE",
      heading: "Donor Pledge to Eligible Collection Centre",
      description:
        "Donors discover nearby eligible collection centres using interactive maps (MapLibre, OpenFreeMap, Amazon Location Places V2) and submit blanket pledges. Pledges are not counted toward verified inventory until physically inspected.",
    },
    {
      id: "stage2",
      code: "STAGE 02",
      shortTitle: "Centre Inspection",
      subtitle: "Physical blanket check",
      eyebrow: "STAGE 02 // CENTRE INSPECTION",
      heading: "Physical Inspection at Collection Centre",
      description:
        "Collection Centre Managers inspect received blankets on arrival and record accepted physical quantities, separating physical verification from unfulfilled pledges.",
    },
    {
      id: "stage3",
      code: "STAGE 03",
      shortTitle: "Verified Inventory",
      subtitle: "Accepted qty only",
      eyebrow: "STAGE 03 // VERIFIED INVENTORY",
      heading: "Verified Physical Inventory Tracking",
      description:
        "Inventory increases strictly based on physically inspected and accepted quantities recorded by collection centres, keeping shelter allocation grounded in verified stock.",
    },
    {
      id: "stage4",
      code: "STAGE 04",
      shortTitle: "NGO Allocation",
      subtitle: "Match shelter demand",
      eyebrow: "STAGE 04 // NGO ALLOCATION",
      heading: "NGO Allocation to Shelter Requests",
      description:
        "Shelter Managers submit winter-relief blanket demand requests, and NGO Admins allocate verified collection-centre inventory to fulfill prioritized shelter requests.",
    },
    {
      id: "stage5",
      code: "STAGE 05",
      shortTitle: "Volunteer Delivery",
      subtitle: "Pickup & transit",
      eyebrow: "STAGE 05 // VOLUNTEER DELIVERY",
      heading: "Volunteer Assignment & Delivery Coordination",
      description:
        "Volunteers handle pickup and delivery coordination with consent-based scoped location updates and real-time notifications via API Gateway WebSockets and DynamoDB Streams.",
    },
    {
      id: "stage6",
      code: "STAGE 06",
      shortTitle: "Shelter OTP Handover",
      subtitle: "6-digit confirmation",
      tone: "warm",
      eyebrow: "STAGE 06 // SHELTER OTP HANDOVER",
      heading: "Six-Digit Shelter OTP Final Handover",
      description:
        "Final delivery handover is confirmed when the Volunteer enters the Shelter Manager's shelter-issued six-digit OTP, closing the traceable relief loop.",
    },
  ],
  defaultStageId: "stage1",
  defaultNodeId: "frontend",
  awsRows: [
    {
      type: "stack",
      nodes: [
        {
          id: "frontend",
          tag: "01 // FRONTEND (VERCEL)",
          label: "Next.js 16 + React + TypeScript (6 Role Portals)",
          eyebrow: "01 // FRONTEND (VERCEL)",
          title: "Next.js 16 + 6 Role-Based Experiences",
          description:
            "Independently deployed Next.js 16 frontend on Vercel serving Donors, NGO Admins, Centre Managers, Shelter Managers, Volunteers, and Super Admins with MapLibre, OpenFreeMap, and Amazon Location Places V2.",
          metaLabel: "DEPLOYMENT SEPARATION",
          meta: "Deployed independently on Vercel; calls serverless Express API on AWS Lambda.",
        },
      ],
    },
    { type: "arrow" },
    {
      type: "grid-2",
      nodes: [
        {
          id: "apigw",
          tag: "02 // API GATEWAY",
          label: "HTTP & WebSocket APIs",
          eyebrow: "02 // AMAZON API GATEWAY",
          title: "API Gateway HTTP & WebSocket APIs",
          description:
            "Routes HTTP REST requests to AWS Lambda while maintaining persistent WebSocket connections for role-specific real-time notifications and inbox updates.",
          metaLabel: "PROTOCOL BOUNDARY",
          meta: "HTTP API -> TypeScript/Express Lambda | WebSocket API -> Real-Time Notifications",
        },
        {
          id: "cognito",
          tag: "03 // AUTH & ROLES",
          label: "Amazon Cognito",
          eyebrow: "03 // AMAZON COGNITO",
          title: "Amazon Cognito Role-Aware Auth",
          description:
            "Authenticates users across six distinct participant roles and enforces server-side authorization boundaries between Donor, NGO Admin, Centre, Shelter, Volunteer, and Super Admin workflows.",
          metaLabel: "SECURITY BOUNDARY",
          meta: "Role-aware profiles with server-side authorization verification.",
        },
      ],
    },
    { type: "arrow" },
    {
      type: "stack",
      nodes: [
        {
          id: "lambda",
          tag: "04 // SERVERLESS COMPUTE",
          label: "AWS Lambda (TypeScript / Express API)",
          tone: "teal",
          eyebrow: "04 // SERVERLESS COMPUTE",
          title: "AWS Lambda + TypeScript/Express Backend",
          description:
            "Packaged via AWS SAM to run the TypeScript/Express backend handling pledges, inspection validation, NGO inventory allocation, volunteer handovers, six-digit OTP confirmation, and event-driven processing.",
          metaLabel: "DEPLOYMENT TOOLING",
          meta: "AWS SAM serverless backend deployed separately from Vercel frontend.",
        },
      ],
    },
    { type: "arrow" },
    {
      type: "grid-3",
      nodes: [
        {
          id: "dynamo",
          tag: "DATA & EVENTS",
          label: "DynamoDB + Streams",
          eyebrow: "05 // DYNAMODB & STREAMS",
          title: "Amazon DynamoDB + DynamoDB Streams",
          description:
            "Stores blanket pledges, inspected inventory, shelter demand, OTP records, and triggers event-driven notification workflows through DynamoDB Streams.",
          metaLabel: "EVENT-DRIVEN PIPELINE",
          meta: "DynamoDB state changes -> DynamoDB Streams -> WebSocket Inbox Alerts",
        },
        {
          id: "s3",
          tag: "STORAGE",
          label: "Amazon S3",
          eyebrow: "06 // AMAZON S3",
          title: "Amazon S3 Document & Asset Storage",
          description:
            "Stores platform documents and workflow assets required across winter-relief coordination endpoints.",
          metaLabel: "SERVERLESS STORAGE",
          meta: "Accessed via authenticated AWS Lambda backend workflows.",
        },
        {
          id: "razorpay_test",
          tag: "DEMO CHECKOUT",
          label: "Razorpay Test Mode",
          tone: "warm",
          eyebrow: "07 // MONETARY DEMO SCOPE",
          title: "Razorpay Test Mode Only",
          description:
            "Demonstrates optional monetary-contribution checkout using Razorpay Test Mode credentials only. WarmBridge does not perform live fundraising or real payment collection.",
          metaLabel: "CRITICAL LIMITATION",
          meta: "Test Mode demonstration only — never real money or live fundraising.",
        },
      ],
    },
  ],
};
