import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { storageGetPrivateStreamRoutes } from "./private-stream";
import { storageGetPublicAssetRoutes } from "./public-asset";

export const storageGetRoutes = new Hono<{ Bindings: WorkerBindings }>();

storageGetRoutes.route("/", storageGetPrivateStreamRoutes);
storageGetRoutes.route("/", storageGetPublicAssetRoutes);
