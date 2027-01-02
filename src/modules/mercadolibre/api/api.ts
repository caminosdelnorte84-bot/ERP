/**
 * Mercado Libre API Client
 *
 * Wrapper para los endpoints principales de la API de Mercado Libre.
 * Este es un cliente sintético/placeholder - la autenticación OAuth real
 * y los endpoints requerirían credenciales de desarrollador y el flow completo.
 */

export type MercadoLibreOrderStatus = 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled';

export type MercadoLibrePaymentMethod =
  | 'credit_card'
  | 'debit_card'
  | 'bank_transfer'
  | 'cash'
  | 'other';

export interface MercadoLibreAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  authorizationUrl: string;
}

export interface MercadoLibreTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  scope: string;
  token_type: string;
}

export interface MercadoLibreOrderListResponse {
  results: any[];
  paging: {
    total: number;
    offset: number;
    limit: number;
  };
}

export interface MercadoLibreProduct {
  id: string;
  title: string;
  price: number;
  currency: string;
  thumbnail: string;
  condition: string;
}

export class MercadoLibreApiClient {
  private accessToken: string | null = null;
  private authConfig: MercadoLibreAuthConfig | null = null;

  setAuthConfig(config: MercadoLibreAuthConfig): void {
    this.authConfig = config;
  }

  setAccessToken(token: string | null): void {
    this.accessToken = token;
  }

  /**
   * Generar la URL de autorización OAuth para que el usuario conecte su cuenta
   */
  getAuthorizationUrl(): string | null {
    if (!this.authConfig) {
      console.error('⚠️ No hay configuración de autenticación. Llama a setAuthConfig primero.');
      return null;
    }
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: this.authConfig.clientId,
      redirect_uri: this.authConfig.redirectUri,
      approval: 'true',
    });
    return `${this.authConfig.authorizationUrl}?${params.toString()}`;
  }

  /**
   * Intercambiar un código de autorización por tokens de acceso
   */
  async exchangeCodeForToken(code: string): Promise<MercadoLibreTokenResponse> {
    if (!this.authConfig) {
      throw new Error('⚠️ No hay configuración de autenticación.');
    }

    const response = await fetch('https://api.mercadolibre.com/oauth/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: this.authConfig.clientId,
        client_secret: this.authConfig.clientSecret,
        redirect_uri: this.authConfig.redirectUri,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Error al intercambiar código: ${errorData.error_description || response.statusText}`);
    }

    return response.json() as Promise<MercadoLibreTokenResponse>;
  }

  /**
   * Refrescar el token de acceso usando el refresh_token
   */
  async refreshAccessToken(refreshToken: string): Promise<MercadoLibreTokenResponse> {
    if (!this.authConfig) {
      throw new Error('⚠️ No hay configuración de autenticación.');
    }

    const response = await fetch('https://api.mercadolibre.com/oauth/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
        client_id: this.authConfig.clientId,
        client_secret: this.authConfig.clientSecret,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Error al refrescar token: ${errorData.error_description || response.statusText}`);
    }

    return response.json() as Promise<MercadoLibreTokenResponse>;
  }

  /**
   * Obtener órdenes del vendedor
   */
  async getSellerOrders(
    options: {
      limit?: number;
      offset?: number;
      status?: MercadoLibreOrderStatus;
    } = {}
  ): Promise<MercadoLibreOrderListResponse> {
    if (!this.accessToken) {
      throw new Error('⚠️ No hay token de acceso. El usuario debe conectar su cuenta primero.');
    }

    const params = new URLSearchParams({
      limit: options.limit?.toString() ?? '50',
      offset: options.offset?.toString() ?? '0',
    });
    if (options.status) {
      params.append('status', options.status);
    }

    const response = await fetch(`https://api.mercadolibre.com/orders/search?${params}`, {
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Error al obtener órdenes: ${errorData.message || response.statusText}`);
    }

    return response.json() as Promise<MercadoLibreOrderListResponse>;
  }

  /**
   * Obtener detalle de una orden específica
   */
  async getOrderDetail(orderId: string): Promise<any> {
    if (!this.accessToken) {
      throw new Error('⚠️ No hay token de acceso.');
    }

    const response = await fetch(`https://api.mercadolibre.com/orders/${orderId}`, {
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Error al obtener detalle de orden: ${errorData.message || response.statusText}`);
    }

    return response.json();
  }

  /**
   * Publicar un producto en Mercado Libre
   */
  async publishProduct(product: MercadoLibreProduct): Promise<any> {
    if (!this.accessToken) {
      throw new Error('⚠️ No hay token de acceso.');
    }

    const response = await fetch('https://api.mercadolibre.com/products', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: product.title,
        price: product.price,
        currency_id: product.currency,
        condition: product.condition || 'new',
        thumbnail: product.thumbnail,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Error al publicar producto: ${errorData.message || response.statusText}`);
    }

    return response.json();
  }

  /**
   * Obtener información de un producto por ID
   */
  async getProduct(productId: string): Promise<any> {
    if (!this.accessToken) {
      throw new Error('⚠️ No hay token de acceso.');
    }

    const response = await fetch(`https://api.mercadolibre.com/products/${productId}`, {
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
      },
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Error al obtener producto: ${errorData.message || response.statusText}`);
    }

    return response.json();
  }
}