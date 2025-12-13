module Api
  module V1
    module Auth
      class RegistrationsController < Api::V1::BaseController
        # Signup is public
        skip_before_action :authenticate_user!, only: [:create]

        # POST /api/v1/auth/signup
        #
        # Expected JSON body:
        # {
        #   "user": {
        #     "email": "user@example.com",
        #     "password": "password123",
        #     "password_confirmation": "password123"
        #   }
        # }
        #
        # Response (201):
        # {
        #   "token": "<jwt>",
        #   "user": { "id": 1, "email": "...", "created_at": "..." }
        # }
        #
        # Notes:
        # - We keep this simple for now: token has no exp claim yet.
        # - Later you can add token expiration and refresh tokens in JwtService without changing this controller.
        def create
          user = User.new(sign_up_params)

          if user.save
            token = JwtService.encode(user_id: user.id)

            render json: {
              token: token,
              user: user_payload(user)
            }, status: :created
          else
            render json: {
              error: "Signup failed",
              details: user.errors.full_messages
            }, status: :unprocessable_entity
          end
        end

        private

        def sign_up_params
          # Add additional permitted fields here as you extend your user profile.
          # Example later:
          # params.require(:user).permit(:email, :password, :password_confirmation, :first_name, :last_name)
          params.require(:user).permit(:email, :password, :password_confirmation)
        end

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
