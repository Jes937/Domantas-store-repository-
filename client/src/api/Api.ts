/* eslint-disable */
/* tslint:disable */
// @ts-nocheck
/*
 * ---------------------------------------------------------------
 * ## THIS FILE WAS GENERATED VIA SWAGGER-TYPESCRIPT-API        ##
 * ##                                                           ##
 * ## AUTHOR: acacode                                           ##
 * ## SOURCE: https://github.com/acacode/swagger-typescript-api ##
 * ---------------------------------------------------------------
 */

export enum Roles {
  Employee = 0,
  Accountant = 1,
  SystemOwner = 2,
}

export enum RequestStatus {
  Pending = 0,
  Approved = 1,
  Rejected = 2,
  Cancelled = 3,
}

export enum HolidayObstacleEnum {
  Illness = 0,
  Other = 1,
}

export enum HolidayAccount {
  Week1To5 = 0,
  Week6 = 1,
}

export interface AuditEntry {
  /** @format date-time */
  time?: string;
  userName?: string;
  action?: string;
  details?: string;
}

export interface LoginResponse {
  token?: string;
}

export interface LoginRequest {
  email?: string;
  password?: string;
}

export interface AccountBalance {
  account?: HolidayAccount;
  /** @format decimal */
  hours?: number;
  /** @format date */
  expiresOn?: string | null;
  /** @format decimal */
  expiringHours?: number;
}

export interface EmployeeBalance {
  userId?: string;
  userName?: string;
  isActive?: boolean;
  /** @format date */
  endDate?: string | null;
  week1To5?: AccountBalance;
  week6?: AccountBalance;
}

export interface HealthResponse {
  status?: string;
  /** @format date-time */
  serverTime?: string;
}

export interface HolidayObstacleSummary {
  holidayObstacleId?: string;
  holidayRequestId?: string;
  type?: HolidayObstacleEnum;
  /** @format date */
  startDate?: string;
  /** @format date */
  endDate?: string;
  status?: RequestStatus;
  /** @format date-time */
  submitted?: string;
  decisionNote?: string | null;
}

export interface CreateHolidayObstacleRequest {
  holidayRequestId?: string;
  type?: HolidayObstacleEnum;
  /** @format date */
  startDate?: string;
  /** @format date */
  endDate?: string;
}

export interface PendingHolidayObstacle {
  holidayObstacleId?: string;
  userName?: string;
  holidayRequestId?: string;
  /** @format date */
  holidayStartDate?: string;
  /** @format date */
  holidayEndDate?: string;
  type?: HolidayObstacleEnum;
  /** @format date */
  startDate?: string;
  /** @format date */
  endDate?: string;
  /** @format date-time */
  submitted?: string;
}

export interface RejectHolidayRequest {
  reason?: string;
}

export interface HolidayRequestSummary {
  requestId?: string;
  /** @format date */
  startDate?: string;
  /** @format date */
  endDate?: string;
  account?: HolidayAccount;
  /** @format decimal */
  hours?: number;
  status?: RequestStatus;
  reason?: string | null;
  cancelRequested?: boolean;
}

export interface CreateHolidayRequest {
  /** @format date */
  startDate?: string;
  /** @format date */
  endDate?: string;
  account?: HolidayAccount;
}

export interface PendingRequest {
  requestId?: string;
  userName?: string;
  /** @format date */
  startDate?: string;
  /** @format date */
  endDate?: string;
  account?: HolidayAccount;
  /** @format decimal */
  hours?: number;
  cancelRequested?: boolean;
}

export interface MainHolidayStatus {
  /** @format int32 */
  year?: number;
  planned?: boolean;
}

export interface TeamCalendarEmployee {
  userId?: string;
  userName?: string;
  days?: TeamCalendarDay[];
}

export interface TeamCalendarDay {
  /** @format date */
  date?: string;
  start?: string | null;
  end?: string | null;
  isHoliday?: boolean;
}

export interface HolidaysDB {
  holidayID?: string;
  holidayName?: string;
  /** @format date */
  holidayDate?: string;
}

export interface CreateHolidaysRequest {
  name?: string;
  /** @format date */
  date?: string;
}

export interface RuleParameterDto {
  key?: string;
  label?: string;
  unit?: string;
  /** @format decimal */
  currentValue?: number;
  versions?: RuleVersionDto[];
}

export interface RuleVersionDto {
  id?: string;
  /** @format decimal */
  value?: number;
  /** @format date */
  effectiveFrom?: string;
  /** @format date-time */
  createdAt?: string;
  createdBy?: string;
  note?: string | null;
  status?: string;
}

export interface RuleChangeRequest {
  ruleKey?: string;
  /** @format decimal */
  value?: number;
  /** @format date */
  effectiveFrom?: string;
  note?: string | null;
}

export interface ScheduleVersion {
  /** @format date */
  effectiveFrom?: string | null;
  /** @format date */
  validUntil?: string | null;
  times?: ScheduleTimes;
}

export interface ScheduleTimes {
  monday?: DayTimes;
  tuesday?: DayTimes;
  wednesday?: DayTimes;
  thursday?: DayTimes;
  friday?: DayTimes;
  saturday?: DayTimes;
  sunday?: DayTimes;
}

export interface DayTimes {
  start?: string | null;
  end?: string | null;
}

export interface TransferRequestSummary {
  requestId?: string;
  /** @format decimal */
  hours?: number;
  status?: RequestStatus;
  /** @format date-time */
  submittedOn?: string;
  reason?: string | null;
}

export interface CreateTransferRequest {
  /** @format decimal */
  hours?: number;
}

export interface PendingTransfer {
  requestId?: string;
  userName?: string;
  /** @format decimal */
  hours?: number;
  /** @format date-time */
  submitted?: string;
}

export interface UserSummary {
  userId?: string;
  userName?: string;
  email?: string;
  role?: Roles;
  isActive?: boolean;
  /** @format date */
  startDate?: string;
  /** @format date */
  endDate?: string | null;
}

export interface CreateUserRequest {
  userName?: string;
  password?: string;
  email?: string;
  role?: Roles;
}

export interface WeekDto {
  /** @format int32 */
  week?: number;
  /** @format int32 */
  year?: number;
  /** @format date */
  monday?: string;
  /** @format date */
  sunday?: string;
}

export type QueryParamsType = Record<string | number, any>;
export type ResponseFormat = keyof Omit<Body, "body" | "bodyUsed">;

export interface FullRequestParams extends Omit<RequestInit, "body"> {
  /** set parameter to `true` for call `securityWorker` for this request */
  secure?: boolean;
  /** request path */
  path: string;
  /** content type of request body */
  type?: ContentType;
  /** query params */
  query?: QueryParamsType;
  /** format of response (i.e. response.json() -> format: "json") */
  format?: ResponseFormat;
  /** request body */
  body?: unknown;
  /** base url */
  baseUrl?: string;
  /** request cancellation token */
  cancelToken?: CancelToken;
}

export type RequestParams = Omit<
  FullRequestParams,
  "body" | "method" | "query" | "path"
>;

export interface ApiConfig<SecurityDataType = unknown> {
  baseUrl?: string;
  baseApiParams?: Omit<RequestParams, "baseUrl" | "cancelToken" | "signal">;
  securityWorker?: (
    securityData: SecurityDataType | null,
  ) => Promise<RequestParams | void> | RequestParams | void;
  customFetch?: typeof fetch;
}

export interface HttpResponse<D extends unknown, E extends unknown = unknown>
  extends Response {
  data: D;
  error: E;
}

type CancelToken = Symbol | string | number;

export enum ContentType {
  Json = "application/json",
  JsonApi = "application/vnd.api+json",
  FormData = "multipart/form-data",
  UrlEncoded = "application/x-www-form-urlencoded",
  Text = "text/plain",
}

export class HttpClient<SecurityDataType = unknown> {
  public baseUrl: string = "http://localhost:5221";
  private securityData: SecurityDataType | null = null;
  private securityWorker?: ApiConfig<SecurityDataType>["securityWorker"];
  private abortControllers = new Map<CancelToken, AbortController>();
  private customFetch = (...fetchParams: Parameters<typeof fetch>) =>
    fetch(...fetchParams);

  private baseApiParams: RequestParams = {
    credentials: "same-origin",
    headers: {},
    redirect: "follow",
    referrerPolicy: "no-referrer",
  };

  constructor(apiConfig: ApiConfig<SecurityDataType> = {}) {
    Object.assign(this, apiConfig);
  }

  public setSecurityData = (data: SecurityDataType | null) => {
    this.securityData = data;
  };

  protected encodeQueryParam(key: string, value: any) {
    const encodedKey = encodeURIComponent(key);
    return `${encodedKey}=${encodeURIComponent(typeof value === "number" ? value : `${value}`)}`;
  }

  protected addQueryParam(query: QueryParamsType, key: string) {
    return this.encodeQueryParam(key, query[key]);
  }

  protected addArrayQueryParam(query: QueryParamsType, key: string) {
    const value = query[key];
    return value.map((v: any) => this.encodeQueryParam(key, v)).join("&");
  }

  protected toQueryString(rawQuery?: QueryParamsType): string {
    const query = rawQuery || {};
    const keys = Object.keys(query).filter(
      (key) => "undefined" !== typeof query[key],
    );
    return keys
      .map((key) =>
        Array.isArray(query[key])
          ? this.addArrayQueryParam(query, key)
          : this.addQueryParam(query, key),
      )
      .join("&");
  }

  protected addQueryParams(rawQuery?: QueryParamsType): string {
    const queryString = this.toQueryString(rawQuery);
    return queryString ? `?${queryString}` : "";
  }

  private contentFormatters: Record<ContentType, (input: any) => any> = {
    [ContentType.Json]: (input: any) =>
      input !== null && (typeof input === "object" || typeof input === "string")
        ? JSON.stringify(input)
        : input,
    [ContentType.JsonApi]: (input: any) =>
      input !== null && (typeof input === "object" || typeof input === "string")
        ? JSON.stringify(input)
        : input,
    [ContentType.Text]: (input: any) =>
      input !== null && typeof input !== "string"
        ? JSON.stringify(input)
        : input,
    [ContentType.FormData]: (input: any) => {
      if (input instanceof FormData) {
        return input;
      }

      return Object.keys(input || {}).reduce((formData, key) => {
        const property = input[key];
        formData.append(
          key,
          property instanceof Blob
            ? property
            : typeof property === "object" && property !== null
              ? JSON.stringify(property)
              : `${property}`,
        );
        return formData;
      }, new FormData());
    },
    [ContentType.UrlEncoded]: (input: any) => this.toQueryString(input),
  };

  protected mergeRequestParams(
    params1: RequestParams,
    params2?: RequestParams,
  ): RequestParams {
    return {
      ...this.baseApiParams,
      ...params1,
      ...(params2 || {}),
      headers: {
        ...(this.baseApiParams.headers || {}),
        ...(params1.headers || {}),
        ...((params2 && params2.headers) || {}),
      },
    };
  }

  protected createAbortSignal = (
    cancelToken: CancelToken,
  ): AbortSignal | undefined => {
    if (this.abortControllers.has(cancelToken)) {
      const abortController = this.abortControllers.get(cancelToken);
      if (abortController) {
        return abortController.signal;
      }
      return void 0;
    }

    const abortController = new AbortController();
    this.abortControllers.set(cancelToken, abortController);
    return abortController.signal;
  };

  public abortRequest = (cancelToken: CancelToken) => {
    const abortController = this.abortControllers.get(cancelToken);

    if (abortController) {
      abortController.abort();
      this.abortControllers.delete(cancelToken);
    }
  };

  public request = async <T = any, E = any>({
    body,
    secure,
    path,
    type,
    query,
    format,
    baseUrl,
    cancelToken,
    ...params
  }: FullRequestParams): Promise<HttpResponse<T, E>> => {
    const secureParams =
      ((typeof secure === "boolean" ? secure : this.baseApiParams.secure) &&
        this.securityWorker &&
        (await this.securityWorker(this.securityData))) ||
      {};
    const requestParams = this.mergeRequestParams(params, secureParams);
    const queryString = query && this.toQueryString(query);
    const payloadFormatter = this.contentFormatters[type || ContentType.Json];
    const responseFormat = format || requestParams.format;

    return this.customFetch(
      `${baseUrl || this.baseUrl || ""}${path}${queryString ? `?${queryString}` : ""}`,
      {
        ...requestParams,
        headers: {
          ...(requestParams.headers || {}),
          ...(type && type !== ContentType.FormData
            ? { "Content-Type": type }
            : {}),
        },
        signal:
          (cancelToken
            ? this.createAbortSignal(cancelToken)
            : requestParams.signal) || null,
        body:
          typeof body === "undefined" || body === null
            ? null
            : payloadFormatter(body),
      },
    ).then(async (response) => {
      const r = response as HttpResponse<T, E>;
      r.data = null as unknown as T;
      r.error = null as unknown as E;

      const responseToParse = responseFormat ? response.clone() : response;
      const data = !responseFormat
        ? r
        : await responseToParse[responseFormat]()
            .then((data) => {
              if (r.ok) {
                r.data = data;
              } else {
                r.error = data;
              }
              return r;
            })
            .catch((e) => {
              r.error = e;
              return r;
            });

      if (cancelToken) {
        this.abortControllers.delete(cancelToken);
      }

      if (!response.ok) throw data;
      return data;
    });
  };
}

/**
 * @title Business Esbjerg Holiday API
 * @version 1.0.0
 * @baseUrl http://localhost:5221
 */
export class Api<
  SecurityDataType extends unknown,
> extends HttpClient<SecurityDataType> {
  audit = {
    /**
     * No description
     *
     * @tags Audit
     * @name AuditGet
     * @request GET:/api/audit-log
     * @secure
     */
    auditGet: (params: RequestParams = {}) =>
      this.request<AuditEntry[], any>({
        path: `/api/audit-log`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),
  };
  auth = {
    /**
     * No description
     *
     * @tags Auth
     * @name AuthLogin
     * @request POST:/api/Auth/Login
     * @secure
     */
    authLogin: (data: LoginRequest, params: RequestParams = {}) =>
      this.request<LoginResponse, any>({
        path: `/api/Auth/Login`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),
  };
  balance = {
    /**
     * No description
     *
     * @tags Balance
     * @name BalanceGet
     * @request GET:/api/balance
     * @secure
     */
    balanceGet: (
      query?: {
        /** @format date */
        date?: string | null;
      },
      params: RequestParams = {},
    ) =>
      this.request<AccountBalance[], any>({
        path: `/api/balance`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Balance
     * @name BalanceGetAll
     * @request GET:/api/balance/all
     * @secure
     */
    balanceGetAll: (params: RequestParams = {}) =>
      this.request<EmployeeBalance[], any>({
        path: `/api/balance/all`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),
  };
  health = {
    /**
     * No description
     *
     * @tags Health
     * @name HealthGet
     * @request GET:/api/Health
     * @secure
     */
    healthGet: (params: RequestParams = {}) =>
      this.request<HealthResponse, any>({
        path: `/api/Health`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),
  };
  holidayObstacle = {
    /**
     * No description
     *
     * @tags HolidayObstacle
     * @name HolidayObstacleCreate
     * @request POST:/api/holiday-obstacles
     * @secure
     */
    holidayObstacleCreate: (
      data: CreateHolidayObstacleRequest,
      params: RequestParams = {},
    ) =>
      this.request<HolidayObstacleSummary, any>({
        path: `/api/holiday-obstacles`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayObstacle
     * @name HolidayObstacleGetMine
     * @request GET:/api/holiday-obstacles/mine
     * @secure
     */
    holidayObstacleGetMine: (params: RequestParams = {}) =>
      this.request<HolidayObstacleSummary[], any>({
        path: `/api/holiday-obstacles/mine`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayObstacle
     * @name HolidayObstacleGetPending
     * @request GET:/api/holiday-obstacles/pending
     * @secure
     */
    holidayObstacleGetPending: (params: RequestParams = {}) =>
      this.request<PendingHolidayObstacle[], any>({
        path: `/api/holiday-obstacles/pending`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayObstacle
     * @name HolidayObstacleGetAll
     * @request GET:/api/holiday-obstacles/all
     * @secure
     */
    holidayObstacleGetAll: (params: RequestParams = {}) =>
      this.request<HolidayObstacleSummary[], any>({
        path: `/api/holiday-obstacles/all`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayObstacle
     * @name HolidayObstacleApprove
     * @request POST:/api/holiday-obstacles/{id}/approve
     * @secure
     */
    holidayObstacleApprove: (id: string, params: RequestParams = {}) =>
      this.request<Blob, any>({
        path: `/api/holiday-obstacles/${id}/approve`,
        method: "POST",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayObstacle
     * @name HolidayObstacleReject
     * @request POST:/api/holiday-obstacles/{id}/reject
     * @secure
     */
    holidayObstacleReject: (
      id: string,
      data: RejectHolidayRequest,
      params: RequestParams = {},
    ) =>
      this.request<Blob, any>({
        path: `/api/holiday-obstacles/${id}/reject`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),
  };
  holidayRequest = {
    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestCreate
     * @request POST:/api/holiday-requests
     * @secure
     */
    holidayRequestCreate: (
      data: CreateHolidayRequest,
      params: RequestParams = {},
    ) =>
      this.request<HolidayRequestSummary, any>({
        path: `/api/holiday-requests`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestGetPending
     * @request GET:/api/holiday-requests/pending
     * @secure
     */
    holidayRequestGetPending: (params: RequestParams = {}) =>
      this.request<PendingRequest[], any>({
        path: `/api/holiday-requests/pending`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestApprove
     * @request POST:/api/holiday-requests/{id}/approve
     * @secure
     */
    holidayRequestApprove: (id: string, params: RequestParams = {}) =>
      this.request<Blob, any>({
        path: `/api/holiday-requests/${id}/approve`,
        method: "POST",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestReject
     * @request POST:/api/holiday-requests/{id}/reject
     * @secure
     */
    holidayRequestReject: (
      id: string,
      data: RejectHolidayRequest,
      params: RequestParams = {},
    ) =>
      this.request<Blob, any>({
        path: `/api/holiday-requests/${id}/reject`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestGetMine
     * @request GET:/api/holiday-requests/mine
     * @secure
     */
    holidayRequestGetMine: (params: RequestParams = {}) =>
      this.request<HolidayRequestSummary[], any>({
        path: `/api/holiday-requests/mine`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestGetMainHoliday
     * @request GET:/api/holiday-requests/main-holiday
     * @secure
     */
    holidayRequestGetMainHoliday: (params: RequestParams = {}) =>
      this.request<MainHolidayStatus, any>({
        path: `/api/holiday-requests/main-holiday`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestCancel
     * @request POST:/api/holiday-requests/{id}/cancel
     * @secure
     */
    holidayRequestCancel: (id: string, params: RequestParams = {}) =>
      this.request<Blob, any>({
        path: `/api/holiday-requests/${id}/cancel`,
        method: "POST",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestGetApproved
     * @request GET:/api/holiday-requests/approved
     * @secure
     */
    holidayRequestGetApproved: (params: RequestParams = {}) =>
      this.request<PendingRequest[], any>({
        path: `/api/holiday-requests/approved`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestCancelApproved
     * @request POST:/api/holiday-requests/{id}/cancel-approved
     * @secure
     */
    holidayRequestCancelApproved: (
      id: string,
      data: RejectHolidayRequest,
      params: RequestParams = {},
    ) =>
      this.request<Blob, any>({
        path: `/api/holiday-requests/${id}/cancel-approved`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestRequestCancel
     * @request POST:/api/holiday-requests/{id}/request-cancel
     * @secure
     */
    holidayRequestRequestCancel: (id: string, params: RequestParams = {}) =>
      this.request<Blob, any>({
        path: `/api/holiday-requests/${id}/request-cancel`,
        method: "POST",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestRejectCancel
     * @request POST:/api/holiday-requests/{id}/reject-cancel
     * @secure
     */
    holidayRequestRejectCancel: (
      id: string,
      data: RejectHolidayRequest,
      params: RequestParams = {},
    ) =>
      this.request<Blob, any>({
        path: `/api/holiday-requests/${id}/reject-cancel`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestGetCalendar
     * @request GET:/api/holiday-requests/calendar
     * @secure
     */
    holidayRequestGetCalendar: (
      query?: {
        /** @format int32 */
        year?: number;
        /** @format int32 */
        month?: number;
      },
      params: RequestParams = {},
    ) =>
      this.request<TeamCalendarEmployee[], any>({
        path: `/api/holiday-requests/calendar`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),
  };
  holidays = {
    /**
     * No description
     *
     * @tags Holidays
     * @name HolidaysCreate
     * @request POST:/api/holidays
     * @secure
     */
    holidaysCreate: (data: CreateHolidaysRequest, params: RequestParams = {}) =>
      this.request<HolidaysDB, any>({
        path: `/api/holidays`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Holidays
     * @name HolidaysGetHolidays
     * @request GET:/api/holidays
     * @secure
     */
    holidaysGetHolidays: (params: RequestParams = {}) =>
      this.request<HolidaysDB[], any>({
        path: `/api/holidays`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Holidays
     * @name HolidaysDelete
     * @request DELETE:/api/holidays/{id}
     * @secure
     */
    holidaysDelete: (id: string, params: RequestParams = {}) =>
      this.request<Blob, any>({
        path: `/api/holidays/${id}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),
  };
  rules = {
    /**
     * No description
     *
     * @tags Rules
     * @name RulesGet
     * @request GET:/api/rules
     * @secure
     */
    rulesGet: (params: RequestParams = {}) =>
      this.request<RuleParameterDto[], any>({
        path: `/api/rules`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Rules
     * @name RulesCreate
     * @request POST:/api/rules
     * @secure
     */
    rulesCreate: (data: RuleChangeRequest, params: RequestParams = {}) =>
      this.request<RuleVersionDto, any>({
        path: `/api/rules`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Rules
     * @name RulesDelete
     * @request DELETE:/api/rules/{id}
     * @secure
     */
    rulesDelete: (id: string, params: RequestParams = {}) =>
      this.request<Blob, any>({
        path: `/api/rules/${id}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),
  };
  schedule = {
    /**
     * No description
     *
     * @tags Schedule
     * @name ScheduleGet
     * @request GET:/api/users/{userId}/schedule
     * @secure
     */
    scheduleGet: (
      userId: string,
      query?: {
        /** @format date */
        date?: string | null;
      },
      params: RequestParams = {},
    ) =>
      this.request<ScheduleVersion, any>({
        path: `/api/users/${userId}/schedule`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Schedule
     * @name ScheduleGetHistory
     * @request GET:/api/users/{userId}/schedule/history
     * @secure
     */
    scheduleGetHistory: (userId: string, params: RequestParams = {}) =>
      this.request<ScheduleVersion[], any>({
        path: `/api/users/${userId}/schedule/history`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Schedule
     * @name ScheduleSave
     * @request PUT:/api/users/{userId}/schedule/{effectiveFrom}
     * @secure
     */
    scheduleSave: (
      userId: string,
      effectiveFrom: string,
      data: ScheduleTimes,
      params: RequestParams = {},
    ) =>
      this.request<Blob, any>({
        path: `/api/users/${userId}/schedule/${effectiveFrom}`,
        method: "PUT",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Schedule
     * @name ScheduleDelete
     * @request DELETE:/api/users/{userId}/schedule/{effectiveFrom}
     * @secure
     */
    scheduleDelete: (
      userId: string,
      effectiveFrom: string,
      params: RequestParams = {},
    ) =>
      this.request<Blob, any>({
        path: `/api/users/${userId}/schedule/${effectiveFrom}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),
  };
  transfer = {
    /**
     * No description
     *
     * @tags Transfer
     * @name TransferCreate
     * @request POST:/api/transfers
     * @secure
     */
    transferCreate: (data: CreateTransferRequest, params: RequestParams = {}) =>
      this.request<TransferRequestSummary, any>({
        path: `/api/transfers`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Transfer
     * @name TransferGetMine
     * @request GET:/api/transfers/mine
     * @secure
     */
    transferGetMine: (params: RequestParams = {}) =>
      this.request<TransferRequestSummary[], any>({
        path: `/api/transfers/mine`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Transfer
     * @name TransferGetPending
     * @request GET:/api/transfers/pending
     * @secure
     */
    transferGetPending: (params: RequestParams = {}) =>
      this.request<PendingTransfer[], any>({
        path: `/api/transfers/pending`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Transfer
     * @name TransferApprove
     * @request POST:/api/transfers/{id}/approve
     * @secure
     */
    transferApprove: (id: string, params: RequestParams = {}) =>
      this.request<Blob, any>({
        path: `/api/transfers/${id}/approve`,
        method: "POST",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Transfer
     * @name TransferReject
     * @request POST:/api/transfers/{id}/reject
     * @secure
     */
    transferReject: (
      id: string,
      data: RejectHolidayRequest,
      params: RequestParams = {},
    ) =>
      this.request<Blob, any>({
        path: `/api/transfers/${id}/reject`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        ...params,
      }),
  };
  user = {
    /**
     * No description
     *
     * @tags User
     * @name UserCreate
     * @request POST:/api/users
     * @secure
     */
    userCreate: (data: CreateUserRequest, params: RequestParams = {}) =>
      this.request<UserSummary, any>({
        path: `/api/users`,
        method: "POST",
        body: data,
        secure: true,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags User
     * @name UserGetAll
     * @request GET:/api/users
     * @secure
     */
    userGetAll: (params: RequestParams = {}) =>
      this.request<UserSummary[], any>({
        path: `/api/users`,
        method: "GET",
        secure: true,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags User
     * @name UserDelete
     * @request DELETE:/api/users/{id}
     * @secure
     */
    userDelete: (id: string, params: RequestParams = {}) =>
      this.request<Blob, any>({
        path: `/api/users/${id}`,
        method: "DELETE",
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags User
     * @name UserUpdate
     * @request PUT:/api/users/{id}
     * @secure
     */
    userUpdate: (
      id: string,
      query?: {
        userName?: string;
        role?: Roles;
      },
      params: RequestParams = {},
    ) =>
      this.request<Blob, any>({
        path: `/api/users/${id}`,
        method: "PUT",
        query: query,
        secure: true,
        ...params,
      }),

    /**
     * No description
     *
     * @tags User
     * @name UserActivate
     * @request POST:/api/users/{id}/activate
     * @secure
     */
    userActivate: (id: string, params: RequestParams = {}) =>
      this.request<Blob, any>({
        path: `/api/users/${id}/activate`,
        method: "POST",
        secure: true,
        ...params,
      }),
  };
  week = {
    /**
     * No description
     *
     * @tags Week
     * @name WeekGet
     * @request GET:/api/weeks
     * @secure
     */
    weekGet: (
      query?: {
        /** @format date */
        date?: string | null;
      },
      params: RequestParams = {},
    ) =>
      this.request<WeekDto, any>({
        path: `/api/weeks`,
        method: "GET",
        query: query,
        secure: true,
        format: "json",
        ...params,
      }),
  };
}
