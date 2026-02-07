import { type Dispatcher, fetch } from 'undici';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type OpenpanelSDKOptions = {
  baseUrl: string;
  clientId: string;
  clientSecret: string;
  errorPrefix?: string;
  dispatcher?: Dispatcher;
};

export type OpenpanelSDKRequestOptions = {
  method: HttpMethod;
  endpoint: string;
  body?: unknown;
  headers?: Record<string, string>;
  query?: Record<string, string | number | boolean | null | undefined>;
};

export type Project = {
  id: string;
  name: string;
  organizationId: string;
  eventsCount: number;
  types: string[];
  domain: string | null;
  image?: string | null;
  cors: string[];
  crossDomain: boolean;
  allowUnsafeRevenueTracking: boolean;
  filters: unknown[];
  deleteAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ProjectsResponse = {
  data: Project[];
};

export type Client = {
  id: string;
  name: string;
  type: 'read' | 'write' | 'root';
  projectId: string;
  organizationId: string;
  ignoreCorsAndSecret: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ClientsResponse = {
  data: Client[];
};

export class OpenpanelSDK {
  private baseUrl: string;
  private clientId: string;
  private clientSecret: string;
  private errorPrefix: string;
  private dispatcher?: Dispatcher;

  constructor({
    baseUrl,
    clientId,
    clientSecret,
    errorPrefix = 'Openpanel API Error',
    dispatcher,
  }: OpenpanelSDKOptions) {
    this.baseUrl = baseUrl;
    this.clientId = clientId;
    this.clientSecret = clientSecret;
    this.errorPrefix = errorPrefix;
    this.dispatcher = dispatcher;
  }

  protected getAuthHeaders(): Record<string, string> {
    return {
      'openpanel-client-id': this.clientId,
      'openpanel-client-secret': this.clientSecret,
    };
  }

  protected async request<T>({
    method,
    endpoint,
    body,
    headers,
    query,
  }: OpenpanelSDKRequestOptions): Promise<T> {
    const authHeaders = this.getAuthHeaders();

    const mergedHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...(headers ?? {}),
    };

    const url = new URL(endpoint, this.baseUrl);

    if (query) {
      for (const [key, value] of Object.entries(query)) {
        if (value === undefined || value === null) {
          continue;
        }

        url.searchParams.set(key, String(value));
      }
    }

    const res = await fetch(url, {
      method,
      headers: mergedHeaders,
      body: body ? JSON.stringify(body) : undefined,
      dispatcher: this.dispatcher,
    });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`${this.errorPrefix} [${res.status}]: ${errorText}`);
    }

    return res.json() as Promise<T>;
  }

  async getProjects(): Promise<Project[]> {
    const response = await this.request<ProjectsResponse>({
      method: 'GET',
      endpoint: '/manage/projects',
    });
    return response.data;
  }

  async getProject(projectId: string): Promise<Project> {
    const response = await this.request<{ data: Project }>({
      method: 'GET',
      endpoint: `/manage/projects/${projectId}`,
    });
    return response.data;
  }

  async getClients(projectId?: string): Promise<Client[]> {
    const query = projectId ? { projectId } : undefined;
    const response = await this.request<ClientsResponse>({
      method: 'GET',
      endpoint: '/manage/clients',
      query,
    });
    return response.data;
  }

  async getMetrics(projectId: string, range: string = '7d'): Promise<MetricsResponse> {
    return this.request<MetricsResponse>({
      method: 'GET',
      endpoint: `/insights/${projectId}/metrics`,
      query: { range },
    });
  }

  async getLiveVisitors(projectId: string): Promise<LiveVisitorsResponse> {
    return this.request<LiveVisitorsResponse>({
      method: 'GET',
      endpoint: `/insights/${projectId}/live`,
    });
  }

  async getCountries(projectId: string, range: string = '7d', limit: number = 20): Promise<CountryData[]> {
    return this.request<CountryData[]>({
      method: 'GET',
      endpoint: `/insights/${projectId}/country`,
      query: { range, limit },
    });
  }

  async getRegions(projectId: string, range: string = '7d', limit: number = 50): Promise<RegionData[]> {
    return this.request<RegionData[]>({
      method: 'GET',
      endpoint: `/insights/${projectId}/region`,
      query: { range, limit },
    });
  }

  async getCities(projectId: string, range: string = '7d', limit: number = 50): Promise<CityData[]> {
    return this.request<CityData[]>({
      method: 'GET',
      endpoint: `/insights/${projectId}/city`,
      query: { range, limit },
    });
  }

  async getPages(projectId: string, range: string = '30d', limit: number = 50, search?: string): Promise<PageData[]> {
    return this.request<PageData[]>({
      method: 'GET',
      endpoint: `/insights/${projectId}/pages`,
      query: { range, limit, ...(search ? { search } : {}) },
    });
  }
}

export type MetricsResponse = {
  metrics: {
    bounce_rate: number;
    unique_visitors: number;
    total_sessions: number;
    avg_session_duration: number;
    total_screen_views: number;
    views_per_session: number;
  };
  series: Array<{
    date: string;
    bounce_rate: number;
    unique_visitors: number;
    total_sessions: number;
    avg_session_duration: number;
    total_screen_views: number;
    views_per_session: number;
  }>;
};

export type LiveVisitorsResponse = {
  visitors: number;
};

export type CountryData = {
  name: string;
  sessions: number;
  bounce_rate?: number;
  avg_session_duration?: number;
  views?: number;
};

export type RegionData = {
  prefix?: string;
  name: string;
  sessions: number;
  bounce_rate?: number;
  avg_session_duration?: number;
  views?: number;
};

export type CityData = {
  prefix?: string;
  name: string;
  sessions: number;
  bounce_rate?: number;
  avg_session_duration?: number;
  views?: number;
};

export type PageData = {
  origin: string;
  path: string;
  sessions: number;
  pageviews: number;
  // Note: The REST API endpoint doesn't return these fields (only tRPC does)
  // They may be undefined if using the REST API
  title?: string;
  avg_duration?: number; // in minutes
  bounce_rate?: number; // percentage
};
