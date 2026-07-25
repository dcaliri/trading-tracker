module Api
  module V1
    class SessionsController < Api::V1::BaseController
      def create
        user = User.find_by(email: params[:email])

        if user&.authenticate(params[:password])
          session[:user_id] = user.id
          render json: { user: { id: user.id, email: user.email, admin: user.admin } }, status: :ok
        else
          render json: { error: "Invalid email or password" }, status: :unauthorized
        end
      end

      def destroy
        session.delete(:user_id)
        head :no_content
      end

      def show
        if current_user
          render json: { user: { id: current_user.id, email: current_user.email, admin: current_user.admin } }
        else
          render json: { user: nil }, status: :unauthorized
        end
      end
    end
  end
end
