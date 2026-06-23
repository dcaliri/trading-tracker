class Goal < ApplicationRecord
  PERIOD_TYPES = %w[daily weekly monthly].freeze

  validates :period_type, presence: true, inclusion: { in: PERIOD_TYPES }
  validates :target_pnl, numericality: true
  validates :start_date, presence: true
  validates :end_date, presence: true
  validate :end_date_after_start_date

  scope :active, -> { where("end_date >= ?", Date.current) }
  scope :for_period, ->(period_type) { where(period_type: period_type) }

  private

  def end_date_after_start_date
    return if end_date.nil? || start_date.nil?

    errors.add(:end_date, "must be after start date") if end_date < start_date
  end
end
