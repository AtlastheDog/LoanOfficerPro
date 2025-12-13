module Api
  module V1
    class BaseController < ApplicationController
      before_action :force_json_format

      rescue_from ActiveRecord::RecordNotFound, with: :render_not_found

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
        render_unauthorized("Authentication required") unless current_user
      end

      def current_user
        return @current_user if defined?(@current_user)

        token = bearer_token
        return @current_user = nil if token.blank?

        payload = JwtService.decode(token)
        @current_user = User.find_by(id: payload["user_id"])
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
        render json: { error: message }, status: :unauthorized
      end

      def render_not_found(exception)
        render json: {
          error: "Not found",
          detail: exception.message
        }, status: :not_found
      end

      # -----------------------------
      # FUTURE NOTES:
      #
      # - Token expiration can be added by checking `payload["exp"]`
      # - Refresh tokens can be layered in without changing controllers
      # - Token revocation can be added via a denylist table
      # -----------------------------
    end
  end
end
