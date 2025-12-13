module Attom
  class PropertyService
    def self.property_client
      @property_client ||= Attom::PropertyClient.new
    end

    def self.avm_client
      @avm_client ||= Attom::AvmClient.new
    end

    # Flow 2: Search by address OR apn using /property/expandedprofile
    def self.search_expanded_profile(address1:, address2:, apn:)
      if apn.present?
        property_client.get("/property/expandedprofile", params: { apn: apn })
      elsif address1.present? && address2.present?
        property_client.get("/property/expandedprofile", params: { address1: address1, address2: address2 })
      else
        raise Attom::Errors::BadRequest, "Provide apn OR address1 + address2"
      end
    end

    # Flow 3: Open property: expandedprofile + avm detail
    def self.property_page(attom_id:)
      raise Attom::Errors::BadRequest, "attom_id is required" if attom_id.to_s.strip.empty?

      profile = property_client.get("/property/expandedprofile", params: { attomId: attom_id })
      avm     = avm_client.get("/detail", params: { attomId: attom_id })

      { attomId: attom_id, profile: profile, avm: avm }
    end
  end
end
