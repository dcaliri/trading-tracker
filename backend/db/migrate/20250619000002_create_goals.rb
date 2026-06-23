class CreateGoals < ActiveRecord::Migration[8.0]
  def change
    create_table :goals do |t|
      t.string :period_type, null: false
      t.decimal :target_pnl, precision: 12, scale: 2, null: false
      t.date :start_date, null: false
      t.date :end_date, null: false

      t.timestamps
    end

    add_index :goals, [:period_type, :start_date, :end_date]
  end
end
