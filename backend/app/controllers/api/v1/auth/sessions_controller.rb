module Api
  module V1
    module Auth
      class SessionsController < Api::V1::BaseController
        # Login is public; everything else requires auth
        skip_before_action :authenticate_user!, only: [:create]
        before_action :authenticate_user!, only: [:me, :destroy]

        # POST /api/v1/auth/login
        #
        # Expected JSON body:
        # {
        #   "email": "user@example.com",
        #   "password": "password123"
        # }
        #
        # Response (200):
        # {
        #   "token": "<jwt>",
        #   "user": { "id": 1, "email": "...", "created_at": "..." }
        # }
        def create
          email = params[:email].to_s.downcase.strip
          password = params[:password].to_s

          if email.blank? || password.blank?
            return render_error(
              code: "invalid_request",
              message: "Email and password are required",
              status: :bad_request,
              details: missing_fields(email: email, password: password)
            )
          end

          # TODO (production hardening):
          # - Add rate limiting for this endpoint (e.g., Rack::Attack).
          # - Consider Devise :lockable if you want account lockout after repeated failures.
          user = User.find_for_authentication(email: email)

          if user&.valid_password?(password)
            # Keep it simple for now: no exp/refresh tokens.
            # FUTURE: Add exp/iat/iss claims in JwtService (and validate them in BaseController).
            token = JwtService.encode(user_id: user.id, iat: Time.now.to_i)

            Rails.logger.info("[auth.login] success user_id=#{user.id}")

            render json: { token: token, user: user_payload(user) }, status: :ok
          else
            # Avoid leaking whether the email exists; always return the same message.
            Rails.logger.warn("[auth.login] failed email=#{email}")

            render_error(
              code: "invalid_credentials",
              message: "Invalid email or password",
              status: :unauthorized
            )
          end
        end

        # GET /api/v1/auth/me
        #
        # Requires:
        # Authorization: Bearer <token>
        #
        # Response (200):
        # { "user": { ... } }
        def me
          render json: { user: user_payload(current_user) }, status: :ok
        end

        # DELETE /api/v1/auth/logout
        #
        # Stateless JWT logout is handled client-side by deleting the token.
        #
        # FUTURE OPTIONS:
        # - Token revocation: store token jti in a denylist and check it in BaseController
        # - Refresh tokens: revoke refresh token(s) here
        def destroy
          render json: { success: true }, status: :ok
        end

        private

        def user_payload(user)
          {
            id: user.id,
            email: user.email,
            created_at: user.created_at
          }
        end

        def render_error(code:, message:, status:, details: nil)
          body = { error: { code: code, message: message } }
          body[:error][:details] = details if details.present?
          render json: body, status: status
        end

        def missing_fields(email:, password:)
          missing = []
          missing << "email" if email.blank?
          missing << "password" if password.blank?
          missing
        end
      end
    end
  end
end
