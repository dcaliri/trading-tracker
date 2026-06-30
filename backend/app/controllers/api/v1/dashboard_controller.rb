class Api::V1::DashboardController < ApplicationController
  def pnls
    period = params[:period] || "today"
    data = DashboardService.new.pnls(period, start_date: params[:start_date], end_date: params[:end_date])
    render json: data
  end

  def daily_breakdown
    start_date = params[:start_date]
    end_date = params[:end_date]
    data = DashboardService.new.daily_breakdown(start_date: start_date, end_date: end_date)
    render json: data
  end
end
