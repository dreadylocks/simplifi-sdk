import type { AxiosRequestConfig, AxiosResponse } from 'axios';
import type { AuthenticatedRequestFn, PaginatedResponse } from './types.js';

/**
 * Follow Quicken's `metaData.nextLink` pagination until exhausted,
 * accumulating all `resources` into a single array.
 *
 * Consumers never see pagination — they get the full result set.
 *
 * @param request - An authenticated request function (handles auth headers / refresh).
 * @param path    - The initial API path, e.g. `"/accounts"`.
 * @param headers - Extra headers to attach to every request (e.g. `Qcs-Dataset-Id`).
 * @param params  - Query parameters for the initial request (e.g. `{ limit: "1000" }`).
 * @returns The accumulated `resources` array from all pages.
 */
export async function unpaginate<T>(
  request: AuthenticatedRequestFn,
  path: string,
  headers?: Record<string, string>,
  params?: Record<string, string>,
): Promise<T[]> {
  const results: T[] = [];
  let nextPath: string | null | undefined = path;

  while (nextPath) {
    const isFollowUp = nextPath !== path;

    const requestConfig: AxiosRequestConfig = {
      method: 'GET',
      url: nextPath,
      headers,
      // Only attach query params on the first request — subsequent
      // pages encode their params in the nextLink URL.
      ...(!isFollowUp && params ? { params } : {}),
    };

    const response: AxiosResponse<PaginatedResponse<T>> =
      await request<PaginatedResponse<T>>(requestConfig);

    results.push(...response.data.resources);
    nextPath = response.data.metaData.nextLink ?? null;
  }

  return results;
}
