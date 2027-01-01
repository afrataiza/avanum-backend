import { createCatalogService } from "../_shared/book-catalog/create-catalog-service.ts";
import { handleCors, jsonHeaders } from "../_shared/http/cors.ts";

function parseIntegerParam(
  value: string | null,
  fallback: number,
  minimum: number,
  maximum?: number,
): number | null {
  if (value === null || value.trim() === "") return fallback;
  if (!/^\\d+$/.test(value.trim())) return null;

  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < minimum) return null;
  if (maximum !== undefined && parsed > maximum) return null;
  return parsed;
}

Deno.serve(async (req) => {
  const corsResponse = handleCors(req);
  if (corsResponse) return corsResponse;

  try {
    const url = new URL(req.url);
    const query = url.searchParams.get("q")?.trim();

    if (!query) {
      return new Response(
        JSON.stringify({
          error: "Query parameter 'q' is required",
        }),
        {
          status: 400,
          headers: {
            ...jsonHeaders(),
          },
        },
      );
    }

    const startIndex = parseIntegerParam(
      url.searchParams.get("startIndex"),
      0,
      0,
    );
    const maxResults = parseIntegerParam(
      url.searchParams.get("maxResults"),
      20,
      1,
      40,
    );

    if (startIndex === null || maxResults === null) {
      return new Response(
        JSON.stringify({
          error: "Invalid pagination parameters",
          details: "startIndex must be a non-negative integer and maxResults must be between 1 and 40",
        }),
        {
          status: 400,
          headers: jsonHeaders(),
        },
      );
    }

    const service = createCatalogService();
    const result = await service.search(query, { startIndex, maxResults });

    return new Response(
      JSON.stringify(result),
      {
        status: 200,
        headers: jsonHeaders(),
      },
    );
  } catch (error) {
    console.error(error);

    return new Response(
      JSON.stringify({
        error: "Failed to search books",
      }),
      {
        status: 500,
        headers: jsonHeaders(),
      },
    );
  }
});