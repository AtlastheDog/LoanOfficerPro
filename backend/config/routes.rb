Rails.application.routes.draw do
  # Health check
  get "up" => "rails/health#show", as: :rails_health_check

  # -----------------------
  # API (JSON) routes
  # -----------------------
  namespace :api do
    namespace :v1 do
      defaults format: :json do
        # Devise-backed JSON auth endpoints (you implement controllers)
        namespace :auth do
          post :signup, to: "registrations#create"
          post :login,  to: "sessions#create"
          delete :logout, to: "sessions#destroy" # optional (useful if you blacklist JWTs)
          get :me, to: "sessions#me"             # optional: return current_user
        end

        # Property flows
        resources :properties, only: [:show] do
          collection do
            get :search
          end
        end
      end
    end
  end

  # -----------------------
  # Optional: keep default Devise HTML routes
  # -----------------------
  # If you still want /users/sign_in etc. for admin/manual testing, keep this.
  # If you want API-only, you can remove this block.
  devise_for :users
end
