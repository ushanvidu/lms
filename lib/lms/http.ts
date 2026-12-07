import { LmsUnavailableError, type LmsAdapter } from "@/lib/lms/types";
import { lmsLinks } from "@/lib/lms/links-core";

/**
 * HttpLmsAdapter (LMS_DRIVER=http): talks to the real LMS. Links already work from LMS_BASE_URL;
 * listClasses waits for the LMS API description (endpoint, auth, response shape) and fails
 * clearly until then, so nothing is imported from a guessed API.
 */
export function httpLmsAdapter(baseUrl: string): LmsAdapter {
  return {
    driver: "http",
    ...lmsLinks(baseUrl),
    async listClasses() {
      throw new LmsUnavailableError("Class import from the LMS isn't connected yet.");
    },
  };
}
