require "net/http"
require "json"

module Attom
  class PropertyClient
    BASE_URL = "https://api.gateway.attomdata.com/propertyapi/v1.0.0".freeze

    def initialize(api_key: ENV.fetch("ATTOM_API_KEY"))
      @api_key = api_key
    end

    def get(path, params: {})
      uri = URI.join(BASE_URL, path)
      uri.query = URI.encode_www_form(params.compact)

      req = Net::HTTP::Get.new(uri)
      req["Accept"] = "application/json"
      req["apikey"] = @api_key

      res = Net::HTTP.start(uri.host, uri.port, use_ssl: true) { |http| http.request(req) }

      handle_response(res)
    end

    private

    def handle_response(res)
      code = res.code.to_i
      body = res.body.to_s

      case code
      when 200
        JSON.parse(body)
      when 400
        raise Errors::BadRequest, "ATTOM 400: #{body[0..500]}"
      else
        raise Errors::UpstreamError, "ATTOM #{code}: #{body[0..500]}"
      end
    end
  end
end
