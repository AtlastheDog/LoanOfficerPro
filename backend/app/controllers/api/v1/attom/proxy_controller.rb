# backend/app/controllers/api/v1/attom/proxy_controller.rb
module Api
  module V1
    module Attom
      class ProxyController < Api::V1::BaseController
        # BaseController already authenticates; no need to repeat before_action here.

        # GET /api/v1/attom/:api_group/*path
        #
        # Examples your frontend will call:
        # /api/v1/attom/property/expandedprofile?address1=...&address2=...
        # /api/v1/attom/property/basicprofile?apn=...
        # /api/v1/attom/transaction/allevents/detail?attomId=...
        #
        def show
          api_group = params[:api_group].to_s
          path      = params[:path].to_s

          unless %w[property transaction].include?(api_group)
            return render json: { error: { code: "bad_request", message: "Invalid api_group" } }, status: :bad_request
          end

          if path.blank?
            return render json: { error: { code: "bad_request", message: "Missing endpoint path" } }, status: :bad_request
          end

          # Only forward query params; never trust/forward headers from client.
          query = request.query_parameters

          payload = ::Attom::Client.get(api_group: api_group, path: path, params: query)

          render json: payload, status: :ok
        rescue ::Attom::Errors::BadRequest => e
          render json: { error: { code: "bad_request", message: e.message } }, status: :bad_request
        rescue ::Attom::Errors::Unauthorized => e
          render json: { error: { code: "upstream_unauthorized", message: e.message } }, status: :bad_gateway
        rescue ::Attom::Errors::UpstreamError => e
          render json: { error: { code: "upstream_error", message: e.message } }, status: :bad_gateway
        rescue StandardError => e
          Rails.logger.error("[AttomProxy] #{e.class}: #{e.message}\n#{e.backtrace&.first(10)&.join("\n")}")
          render json: { error: { code: "internal_error", message: "Internal server error" } }, status: :internal_server_error
        end
      end
    end
  end
end
