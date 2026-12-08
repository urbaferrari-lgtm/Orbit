import { Router } from "express";
import { Candidate, Job } from "./models.js";
import { auth, asyncHandler } from "./middleware.js";
import { fail, ok } from "./utils.js";

const router = Router();
router.use(auth);

function score(candidate, job) {
  const required = (job.requiredSkills || []).map((skill) => skill.trim().toLowerCase()).filter(Boolean);
  const candidateSkills = new Set((candidate.skills || []).map((skill) => skill.trim().toLowerCase()));
  const matchedSkills = [...new Set(required)].filter((skill) => candidateSkills.has(skill));
  const missingSkills = [...new Set(required)].filter((skill) => !candidateSkills.has(skill));
  const score = required.length ? Math.round((matchedSkills.length / required.length) * 100) : 0;
  return {
    candidateId: candidate.id,
    jobId: job.id,
    candidateName: candidate.name,
    jobTitle: job.title,
    company: job.company,
    compatibilityScore: score,
    matchedSkills,
    missingSkills,
    explanation: required.length
      ? `Matches ${matchedSkills.length} of ${required.length} required skills.`
      : "This job has no required skills listed, so a skills score cannot be calculated."
  };
}

router.get("/candidates/:candidateId/jobs", asyncHandler(async (req, res) => {
  const candidate = await Candidate.findOne({ _id: req.params.candidateId, owner: req.user.id });
  if (!candidate) throw fail(404, "Candidate not found");
  const jobs = await Job.find({ owner: req.user.id });
  const results = jobs.map((job) => score(candidate, job))
    .sort((left, right) => right.compatibilityScore - left.compatibilityScore);
  ok(res, results);
}));

router.get("/jobs/:jobId/candidates", asyncHandler(async (req, res) => {
  const job = await Job.findOne({ _id: req.params.jobId, owner: req.user.id });
  if (!job) throw fail(404, "Job not found");
  const candidates = await Candidate.find({ owner: req.user.id });
  const results = candidates.map((candidate) => score(candidate, job))
    .sort((left, right) => right.compatibilityScore - left.compatibilityScore);
  ok(res, results);
}));

router.get("/candidates/:candidateId/jobs/:jobId", asyncHandler(async (req, res) => {
  const [candidate, job] = await Promise.all([
    Candidate.findOne({ _id: req.params.candidateId, owner: req.user.id }),
    Job.findOne({ _id: req.params.jobId, owner: req.user.id })
  ]);
  if (!candidate) throw fail(404, "Candidate not found");
  if (!job) throw fail(404, "Job not found");
  ok(res, score(candidate, job));
}));

export default router;
