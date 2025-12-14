module Api
  module V1
    module Auth
      class RegistrationsController < Api::V1::BaseController
        # Signup is public
        skip_before_action :authenticate_user!, only: [:create], raise: false

        # POST /api/v1/auth/signup
        #
        # Expected JSON body:
        # {
        #   "user": {
        #     "first_name": "Matthew",
        #     "last_name": "Casey",
        #     "email": "user@example.com",
        #     "password": "password123",
        #     "password_confirmation": "password123"
        #   }
        # }
        #
        # Response (201):
        # {
        #   "token": "<jwt>",
        #   "user": { "id": 1, "email": "...", "first_name": "...", "last_name": "...", ... }
        # }
        def create
          user = User.new(sign_up_params)

          # Normalize email (Devise does some of this, but making it explicit helps)
          user.email = user.email.to_s.downcase.strip

          # Ensure sane defaults exist (your DB defaults already do this, but this keeps intent clear)
          user.request_count ||= 0
          user.max_requests  ||= 360

          if user.save
            token = JwtService.encode(user_id: user.id)

            render json: {
              token: token,
              user: user_payload(user)
            }, status: :created
          else
            render json: {
              error: "Signup failed",
              code: "SIGNUP_FAILED",
              field_errors: user.errors.to_hash(true),  # { email: ["has already been taken"], ... }
              details: user.errors.full_messages
            }, status: :unprocessable_entity
          end
        rescue ActionController::ParameterMissing => e
          render json: {
            error: "Invalid request payload",
            code: "BAD_REQUEST",
            details: [e.message]
          }, status: :bad_request
        rescue JwtService::DecodeError
          # Very unlikely here, but keeps error handling consistent
          render json: {
            error: "Authentication token error",
            code: "TOKEN_ERROR"
          }, status: :internal_server_error
        rescue StandardError => e
          # Production-lean: don't leak internals to clients.
          Rails.logger.error("[Signup] #{e.class}: #{e.message}\n#{e.backtrace&.first(10)&.join("\n")}")

          render json: {
            error: "Internal server error",
            code: "INTERNAL_ERROR"
          }, status: :internal_server_error
        end

        private

        def sign_up_params
          # IMPORTANT: include first_name / last_name now that they exist in schema
          params.require(:user).permit(
            :email,
            :password,
            :password_confirmation,
            :first_name,
            :last_name
          )
        end

        def user_payload(user)
          {
            id: user.id,
            email: user.email,
            first_name: user.first_name,
            last_name: user.last_name,
            request_count: user.request_count,
            max_requests: user.max_requests,
            created_at: user.created_at
          }
        end
      end
    end
  end
end
