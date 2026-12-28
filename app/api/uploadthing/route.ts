import { ourFileRouter } from "@/app/api/uploadthing/core";
import { createRouteHandler } from "uploadthing/next";

export const { POST, GET } = createRouteHandler({
  router: ourFileRouter,
});
