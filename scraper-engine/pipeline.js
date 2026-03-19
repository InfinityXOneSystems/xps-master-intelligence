import { Client } from 'pg';
import Redis from 'ioredis';
import fetch from 'node-fetch';

/**
 * XPS Lead Generation Pipeline
 * Connects Firecrawl + Steel Browser -> Postgres (Seed List) -> OpenClaw
 */

const db = new Client({
  connectionString: process.env.DATABASE_URL || 'postgres://postgres:password@postgres:5432/xps_db'
});

const redis = new Redis(process.env.REDIS_URL || 'redis://redis:6379');

async function initializeDatabase() {
  await db.connect();
  
  // Seed List System Table
  await db.query(`
    CREATE TABLE IF NOT EXISTS lead_seed_list (
      id SERIAL PRIMARY KEY,
      company_name VARCHAR(255),
      website_url TEXT,
      scraped_data JSONB,
      status VARCHAR(50) DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `);
  
  console.log("Database initialized: Lead Seed List system ready.");
}

async function triggerOpenClawEnrichment(leadId, data) {
  const orchestratorUrl = process.env.OPENCLAW_URL || 'http://orchestrator:18789';
  
  console.log(`Triggering OpenClaw orchestrator to enrich lead ${leadId}...`);
  // This sends a command to OpenClaw to process the lead
  try {
    await fetch(`${orchestratorUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: `Analyze this newly scraped lead data and determine the best outreach strategy: ${JSON.stringify(data)}`
      })
    });
  } catch (e) {
    console.error("OpenClaw orchestrator not reachable yet, but pipeline is ready.");
  }
}

async function runPipeline() {
  await initializeDatabase();
  console.log("XPS Universal Connector System and Lead Gen Pipeline are standing by...");
  // Scraper logic using Firecrawl and Steel would execute here
}

runPipeline().catch(console.error);