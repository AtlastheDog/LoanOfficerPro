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
            return render json: { error: "Email and password are required" }, status: :bad_request
          end

          user = User.find_for_authentication(email: email)

          if user&.valid_password?(password)
            token = JwtService.encode(user_id: user.id)

            Rails.logger.info("[auth.login] success user_id=#{user.id}")

            render json: { token: token, user: user_payload(user) }, status: :ok
          else
            # Avoid leaking whether the email exists; same message for all failures.
            Rails.logger.warn("[auth.login] failed email=#{email}")

            render json: { error: "Invalid email or password" }, status: :unauthorized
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
        # With simple stateless JWT, logout is usually handled client-side by deleting the token.
        # We still provide this endpoint so your frontend can call it to "complete" a logout flow.
        #
        # FUTURE OPTIONS:
        # - Add JWT revocation (denylist table) and record the token jti here.
        # - Add refresh tokens and revoke refresh token on logout.
        def destroy
          render json: { success: true }, status: :ok
        end

        private

        # Keep user payload minimal and stable for the frontend.
        # Add fields here as your UI needs them (first_name, last_name, limits, etc.).
        def user_payload(user)
          {
            id: user.id,
            email: user.email,
            created_at: user.created_at
          }
        end
      end
    end
  end
end
