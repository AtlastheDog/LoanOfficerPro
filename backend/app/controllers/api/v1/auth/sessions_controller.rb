# backend/app/controllers/api/v1/auth/sessions_controller.rb

module Api
  module V1
    module Auth
      class SessionsController < Api::V1::BaseController
        # Login is public; everything else requires auth
        skip_before_action :authenticate_user!, only: [:create]
        before_action :authenticate_user!, only: [:me, :destroy]

        # POST /api/v1/auth/login
        #
        # Accepts either:
        # { "user": { "email": "user@example.com", "password": "Password1" } }
        # OR
        # { "email": "user@example.com", "password": "Password1" }
        #
        # Response (200):
        # { "token": "<jwt>", "user": { ... } }
        def create
          email, password = extract_credentials

          if email.blank? || password.blank?
            return render_error(
              code: "invalid_request",
              message: "Email and password are required",
              status: :bad_request,
              details: missing_fields(email: email, password: password)
            )
          end

          # Normalize email for consistency
          email = email.to_s.downcase.strip

          user = User.find_for_authentication(email: email)

          if user&.valid_password?(password)
            # Keep it simple for now (stateless JWT).
            # If you later add exp/iss/aud, do it inside JwtService + BaseController validation.
            token = JwtService.encode(user_id: user.id, iat: Time.now.to_i)

            Rails.logger.info("[auth.login] success user_id=#{user.id}")

            render json: { token: token, user: user_payload(user) }, status: :ok
          else
            # Avoid leaking whether an account exists
            Rails.logger.warn("[auth.login] failed email=#{email}")

            render_error(
              code: "invalid_credentials",
              message: "Invalid email or password",
              status: :unauthorized
            )
          end
        rescue ActionController::ParameterMissing => e
          render_error(
            code: "bad_request",
            message: "Invalid request payload",
            status: :bad_request,
            details: [e.message]
          )
        rescue StandardError => e
          Rails.logger.error("[auth.login] #{e.class}: #{e.message}\n#{e.backtrace&.first(10)&.join("\n")}")

          render_error(
            code: "internal_error",
            message: "Internal server error",
            status: :internal_server_error
          )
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
        # Endpoint exists for frontend flow symmetry.
        def destroy
          render json: { success: true }, status: :ok
        end

        private

        # Accepts both nested and top-level credential formats.
        def extract_credentials
          if params[:user].is_a?(ActionController::Parameters) || params[:user].is_a?(Hash)
            u = params.require(:user)
            [u[:email].to_s, u[:password].to_s]
          else
            [params[:email].to_s, params[:password].to_s]
          end
        end

        # Keep payload minimal + stable for FE
        def user_payload(user)
          {
            id: user.id,
            email: user.email,
            first_name: user.respond_to?(:first_name) ? user.first_name : nil,
            last_name: user.respond_to?(:last_name) ? user.last_name : nil,
            request_count: user.respond_to?(:request_count) ? user.request_count : nil,
            max_requests: user.respond_to?(:max_requests) ? user.max_requests : nil,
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
