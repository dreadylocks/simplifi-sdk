import { describe, it, expect, vi } from 'vitest';
import type { AxiosResponse } from 'axios';
import { unpaginate } from './paginator.js';
import type { AuthenticatedRequestFn, PaginatedResponse } from './types.js';

/** Helper to build a mock paginated response. */
function mockPaginatedResponse<T>(
  resources: T[],
  nextLink: string | null = null,
): AxiosResponse<PaginatedResponse<T>> {
  return {
    data: { resources, metaData: { nextLink } },
    status: 200,
    statusText: 'OK',
    headers: {},
    config: {} as never,
  };
}

describe('unpaginate', () => {
  it('should return resources from a single page', async () => {
    const request = vi.fn<AuthenticatedRequestFn>().mockResolvedValueOnce(
      mockPaginatedResponse([{ id: '1' }, { id: '2' }]),
    );

    const result = await unpaginate<{ id: string }>(request, '/things');

    expect(result).toEqual([{ id: '1' }, { id: '2' }]);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('should follow nextLink across multiple pages', async () => {
    const request = vi
      .fn<AuthenticatedRequestFn>()
      .mockResolvedValueOnce(
        mockPaginatedResponse([{ id: '1' }], '/things?page=2'),
      )
      .mockResolvedValueOnce(
        mockPaginatedResponse([{ id: '2' }], '/things?page=3'),
      )
      .mockResolvedValueOnce(mockPaginatedResponse([{ id: '3' }]));

    const result = await unpaginate<{ id: string }>(request, '/things');

    expect(result).toEqual([{ id: '1' }, { id: '2' }, { id: '3' }]);
    expect(request).toHaveBeenCalledTimes(3);
  });

  it('should return an empty array when there are no resources', async () => {
    const request = vi
      .fn<AuthenticatedRequestFn>()
      .mockResolvedValueOnce(mockPaginatedResponse([]));

    const result = await unpaginate(request, '/empty');

    expect(result).toEqual([]);
  });

  it('should pass headers and params on the initial request', async () => {
    const request = vi
      .fn<AuthenticatedRequestFn>()
      .mockResolvedValueOnce(mockPaginatedResponse([]));

    await unpaginate(
      request,
      '/things',
      { 'Qcs-Dataset-Id': 'ds-1' },
      { limit: '1000' },
    );

    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        headers: expect.objectContaining({ 'Qcs-Dataset-Id': 'ds-1' }),
        params: expect.objectContaining({ limit: '1000' }),
      }),
    );
  });

  it('should propagate request errors', async () => {
    const request = vi
      .fn<AuthenticatedRequestFn>()
      .mockRejectedValueOnce(new Error('network failure'));

    await expect(unpaginate(request, '/things')).rejects.toThrow(
      'network failure',
    );
  });
});
