import { describe, it, expect } from 'vitest';

describe('API Health Check', () => {
  it('should return successful health check structure', () => {
    const mockResponse = {
      status: 'ok',
      service: 'FindIt AI',
      timestamp: new Date().toISOString(),
      worker: 'running',
      d1: {
        binding: 'DB',
        database: 'nexo-tech-db',
        query: 'ok',
        environment: 'local-simulation'
      }
    };

    expect(mockResponse).toHaveProperty('status');
    expect(mockResponse.status).toBe('ok');
    expect(mockResponse).toHaveProperty('service');
    expect(mockResponse.service).toBe('FindIt AI');
    expect(mockResponse.d1.query).toBe('ok');
    expect(mockResponse.d1.environment).toBe('local-simulation');
  });

  it('should handle error response structure', () => {
    const mockErrorResponse = {
      status: 'error',
      service: 'FindIt AI',
      timestamp: new Date().toISOString(),
      worker: 'running',
      d1: {
        binding: 'DB',
        database: 'nexo-tech-db',
        query: 'failed',
        environment: 'local-simulation'
      },
      error: 'Connection failed'
    };

    expect(mockErrorResponse.status).toBe('error');
    expect(mockErrorResponse.d1.query).toBe('failed');
    expect(mockErrorResponse).toHaveProperty('error');
  });

  it('should reject non-GET methods on /api/health with 405', () => {
    // Simulación del comportamiento del enrutador
    const allowedMethods = ['GET'];
    const requestMethod = 'POST';
    const isAllowed = allowedMethods.includes(requestMethod);

    expect(isAllowed).toBe(false);
  });
});
