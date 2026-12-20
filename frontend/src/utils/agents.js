// Each agent gets its own subtle accent. The actual colors live in
// index.css so they can adapt to light / dark themes.
export const AGENT_TONES = {
  Auto: "agent-auto",
  Chat: "agent-chat",
  Coding: "agent-coding",
  PDF: "agent-pdf",
  PPT: "agent-ppt",
  Vision: "agent-vision",
  Search: "agent-search",
}

export const agentToneClass = (label) => AGENT_TONES[label] || AGENT_TONES.Auto
