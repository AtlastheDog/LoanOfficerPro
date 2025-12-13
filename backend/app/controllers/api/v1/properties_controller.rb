module Api
  module V1
    class PropertiesController < Api::V1::BaseController
      before_action :authenticate_user!

      # GET /api/v1/properties/search?address1=...&address2=...
      # GET /api/v1/properties/search?apn=...
      #
      # Goal: single ATTOM request to /property/expandedprofile
      def search
        address1 = params[:address1].to_s.strip
        address2 = params[:address2].to_s.strip
        apn      = params[:apn].to_s.strip

        if apn.blank? && (address1.blank? || address2.blank?)
          return render json: {
            error: "Provide either apn OR address1 + address2"
          }, status: :bad_request
        end

        result = Attom::PropertyService.search_expanded_profile(
          address1: address1.presence,
          address2: address2.presence,
          apn: apn.presence
        )

        render json: result, status: :ok
      rescue Attom::Errors::BadRequest => e
        render json: { error: e.message }, status: :bad_request
      rescue Attom::Errors::UpstreamError => e
        render json: { error: "ATTOM provider error", detail: e.message }, status: :bad_gateway
      rescue NameError => e
        # Helpful error if the service layer hasn't been created yet.
        render json: {
          error: "Backend not fully configured",
          detail: "Missing ATTOM service layer (Attom::PropertyService). Create it next.",
          exception: e.message
        }, status: :not_implemented
      end

      # GET /api/v1/properties/:id
      #
      # Goal: when opening a property, fetch:
      # - ATTOM Property API: /property/expandedprofile
      # - ATTOM AVM API: /attomavm/detail
      #
      # Here, :id is treated as attom_id (ATTOM-first approach).
      def show
        attom_id = params[:id].to_s.strip
        return render json: { error: "attom_id is required" }, status: :bad_request if attom_id.blank?

        payload = Attom::PropertyService.property_page(attom_id: attom_id)

        render json: payload, status: :ok
      rescue Attom::Errors::BadRequest => e
        render json: { error: e.message }, status: :bad_request
      rescue Attom::Errors::UpstreamError => e
        render json: { error: "ATTOM provider error", detail: e.message }, status: :bad_gateway
      rescue NameError => e
        render json: {
          error: "Backend not fully configured",
          detail: "Missing ATTOM service layer (Attom::PropertyService). Create it next.",
          exception: e.message
        }, status: :not_implemented
      end
    end
  end
end
