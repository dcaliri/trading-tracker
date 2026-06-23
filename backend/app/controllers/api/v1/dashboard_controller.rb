class Api::V1::DashboardController < ApplicationController
  def pnls
    period = params[:period] || "today"
    data = DashboardService.new.pnls(period)
    render json: data
  end
end
