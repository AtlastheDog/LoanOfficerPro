# backend/app/controllers/api/v1/base_controller.rb

module Api
  module V1
    class BaseController < ApplicationController
      before_action :force_json_format

      rescue_from ActiveRecord::RecordNotFound, with: :render_not_found
      rescue_from JwtService::DecodeError, with: :render_invalid_token

      private

      # -----------------------------
      # Request / Response handling
      # -----------------------------
      def force_json_format
        request.format = :json
      end

      # -----------------------------
      # Authentication helpers
      # -----------------------------
      def authenticate_user!
        return if current_user
        render_unauthorized("Authentication required")
      end

      def current_user
        return @current_user if defined?(@current_user)

        token = bearer_token
        return @current_user = nil if token.blank?

        payload = JwtService.decode(token)

        # JwtService.decode returns string keys in our implementation
        user_id = payload["user_id"] || payload[:user_id]

        @current_user = User.find_by(id: user_id)
      rescue JwtService::DecodeError, ActiveRecord::RecordNotFound
        @current_user = nil
      end

      def bearer_token
        header = request.headers["Authorization"].to_s
        return nil unless header.start_with?("Bearer ")

        header.split(" ", 2).last
      end

      # -----------------------------
      # Error rendering
      # -----------------------------
      def render_unauthorized(message = "Unauthorized")
        render json: { error: { code: "unauthorized", message: message } }, status: :unauthorized
      end

      def render_invalid_token(_e)
        render json: { error: { code: "invalid_token", message: "Invalid or expired token" } }, status: :unauthorized
      end

      def render_not_found(exception)
        render json: {
          error: {
            code: "not_found",
            message: "Not found",
            detail: exception.message
          }
        }, status: :not_found
      end

      # -----------------------------
      # FUTURE NOTES:
      # - Add exp validation here if you add exp to JwtService
      # - Add denylist lookup here if you implement token revocation
      # -----------------------------
    end
  end
end
