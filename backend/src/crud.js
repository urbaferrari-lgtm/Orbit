import { Router } from "express";
import { z } from "zod";
import { auth, asyncHandler } from "./middleware.js";
import { ok, fail } from "./utils.js";

export function crudRoutes(Model, schema, displayName, options = {}) {
  const router = Router();
  router.use(auth);

  router.get("/", asyncHandler(async (req, res) => {
    const { search = "", page = 1, limit = 50 } = req.query;
    const pageNumber = Number(page);
    const pageSize = Number(limit);
    if (!Number.isInteger(pageNumber) || pageNumber < 1) throw fail(400, "page must be a positive integer");
    if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) throw fail(400, "limit must be an integer from 1 to 100");
    const query = options.buildListQuery
      ? options.buildListQuery(req)
      : { owner: req.user.id };
    if (search && !options.buildListQuery) {
      const escapedSearch = String(search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.$or = [
        { name: { $regex: escapedSearch, $options: "i" } },
        { title: { $regex: escapedSearch, $options: "i" } },
        { company: { $regex: escapedSearch, $options: "i" } },
        { email: { $regex: escapedSearch, $options: "i" } }
      ].filter((condition) => Object.keys(condition).length);
    }
    const skip = (pageNumber - 1) * pageSize;
    const [items, total] = await Promise.all([
      Model.find(query).sort({ createdAt: -1 }).skip(skip).limit(pageSize),
      Model.countDocuments(query)
    ]);
    ok(res, items, 200, { total, page: pageNumber, limit: pageSize });
  }));

  router.post("/", asyncHandler(async (req, res) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) throw fail(400, parsed.error.issues[0]?.message || "Invalid input");
    const item = await Model.create({ ...parsed.data, owner: req.user.id });
    ok(res, item, 201);
  }));

  router.get("/:id", asyncHandler(async (req, res) => {
    const item = await Model.findOne({ _id: req.params.id, owner: req.user.id });
    if (!item) throw fail(404, `${displayName} not found`);
    ok(res, item);
  }));

  router.put("/:id", asyncHandler(async (req, res) => {
    const parsed = schema.partial().safeParse(req.body);
    if (!parsed.success) throw fail(400, parsed.error.issues[0]?.message || "Invalid input");
    const item = await Model.findOneAndUpdate({ _id: req.params.id, owner: req.user.id }, parsed.data, { new: true, runValidators: true });
    if (!item) throw fail(404, `${displayName} not found`);
    ok(res, item);
  }));

  router.delete("/:id", asyncHandler(async (req, res) => {
    const item = await Model.findOneAndDelete({ _id: req.params.id, owner: req.user.id });
    if (!item) throw fail(404, `${displayName} not found`);
    ok(res, { id: item.id });
  }));

  return router;
}
