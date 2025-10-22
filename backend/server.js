// Create a basic Express.js server that listens on port 5001.
// Use the express.json() middleware to parse JSON bodies.
// Use the cors middleware to allow requests from other origins.

const express = require('express');
const cors = require('cors');

const { courseModules, motivationalTips } = require('./data');

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors());
app.use(express.json());

// Simple test route
app.get('/', (req, res) => {
  res.json({ message: 'Student Success Planner backend is running' });
});

// Helper: generate plan
function generatePlan(dailyHours, planDuration) {
  // Create a mutable copy of modules with remaining hours
  const modules = courseModules.map(m => ({ ...m, remaining: m.duration }));
  let currentIndex = 0;

  const plan = [];

  for (let day = 1; day <= planDuration; day++) {
    let available = Number(dailyHours) || 0;
    const tasks = [];

    while (available > 0 && currentIndex < modules.length) {
      const mod = modules[currentIndex];
      if (mod.remaining <= 0) {
        currentIndex++;
        continue;
      }

      const allocate = Math.min(mod.remaining, available);

      if (allocate === mod.duration) {
        // allocating whole module in one go
        tasks.push(`Complete ${mod.title} (${allocate} hour${allocate > 1 ? 's' : ''})`);
      } else if (allocate === mod.remaining) {
        // finishing a previously started module
        tasks.push(`Finish ${mod.title} (${allocate} hour${allocate > 1 ? 's' : ''})`);
      } else {
        // partial allocation
        tasks.push(`Continue ${mod.title} (${allocate} hour${allocate > 1 ? 's' : ''})`);
      }

      mod.remaining -= allocate;
      available -= allocate;

      if (mod.remaining <= 0) currentIndex++;
    }

    // If no modules left or no tasks assigned, suggest review/practice
    if (tasks.length === 0) {
      if (currentIndex >= modules.length) {
        tasks.push('All modules completed — use this time for review, practice, or project work.');
      } else if (available > 0) {
        tasks.push(`Use ${available} hour${available > 1 ? 's' : ''} for review/practice.`);
      } else {
        tasks.push('No tasks allocated for today.');
      }
    }

    const tip = motivationalTips[Math.floor(Math.random() * motivationalTips.length)];

    plan.push({ day, tasks, motivationalTip: tip });
  }

  return plan;
}

// API: POST /api/generate-plan
app.post('/api/generate-plan', (req, res) => {
  try {
    const { dailyHours, planDuration } = req.body;

    if (typeof dailyHours !== 'number' || dailyHours <= 0) {
      return res.status(400).json({ error: 'dailyHours must be a positive number' });
    }

    const allowedDurations = [7, 15, 30];
    if (typeof planDuration !== 'number' || !allowedDurations.includes(planDuration)) {
      return res.status(400).json({ error: `planDuration must be one of ${allowedDurations.join(', ')}` });
    }

    const plan = generatePlan(dailyHours, planDuration);

    return res.json({ plan });
  } catch (err) {
    console.error('Error generating plan', err);
    return res.status(500).json({ error: 'Server error generating plan' });
  }
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
