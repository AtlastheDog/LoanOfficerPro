# backend/app/controllers/api/v1/base_controller.rb

module Api
  module V1
    class BaseController < ApplicationController
      # API controllers don't use CSRF protection.
      # If you later add cookie-based sessions, handle CSRF in a separate HTML controller.

      before_action :authenticate_user!

      attr_reader :current_user

      private

      # -----------------------------------------
      # Authentication (JWT)
      # -----------------------------------------
      def authenticate_user!
        header = request.headers["Authorization"].to_s
        token  = header.split(" ").last

        return render_unauthorized("Missing authorization token") if token.blank?

        decoded = JwtService.decode(token)

        # JwtService.decode often returns string keys (e.g. "user_id")
        user_id = decoded["user_id"] || decoded[:user_id]

        @current_user = User.find_by(id: user_id)
        return render_unauthorized("Invalid token") unless @current_user
      rescue JwtService::DecodeError => e
        Rails.logger.warn("[auth] JWT decode failed: #{e.message}")
        render_unauthorized("Invalid token")
      end

      def render_unauthorized(message)
        render json: {
          error: {
            code: "unauthorized",
            message: message
          }
        }, status: :unauthorized
      end
    end
  end
end
