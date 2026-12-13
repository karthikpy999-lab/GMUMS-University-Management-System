package com.gmu.university.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class FeedbackSchemaPatchRunner implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(FeedbackSchemaPatchRunner.class);
    private final JdbcTemplate jdbc;

    public FeedbackSchemaPatchRunner(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void run(ApplicationArguments args) {
        ensureColumn("feedback", "campaign_id", "ALTER TABLE feedback ADD COLUMN campaign_id BIGINT NULL");
        ensureIndex("feedback", "idx_feedback_campaign", "CREATE INDEX idx_feedback_campaign ON feedback (campaign_id, created_at)");
        // FK added only when missing; ignore failures to stay backward-compatible.
        ensureFk("feedback", "fk_feedback_campaign", "ALTER TABLE feedback ADD CONSTRAINT fk_feedback_campaign FOREIGN KEY (campaign_id) REFERENCES feedback_campaigns(id)");
    }

    private void ensureColumn(String table, String column, String sql) {
        try {
            Integer count = jdbc.queryForObject(
                    "SELECT COUNT(*) FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name=? AND column_name=?",
                    Integer.class, table, column);
            if (count != null && count == 0) {
                jdbc.execute(sql);
                log.info("Applied schema patch: {}", sql);
            }
        } catch (Exception e) {
            log.warn("Schema patch skipped for {}.{}: {}", table, column, e.getMessage());
        }
    }

    private void ensureIndex(String table, String index, String sql) {
        try {
            Integer count = jdbc.queryForObject(
                    "SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name=? AND index_name=?",
                    Integer.class, table, index);
            if (count != null && count == 0) {
                jdbc.execute(sql);
                log.info("Applied schema patch: {}", sql);
            }
        } catch (Exception e) {
            log.warn("Schema patch skipped for index {}.{}: {}", table, index, e.getMessage());
        }
    }

    private void ensureFk(String table, String fk, String sql) {
        try {
            Integer count = jdbc.queryForObject(
                    "SELECT COUNT(*) FROM information_schema.table_constraints WHERE constraint_schema = DATABASE() AND table_name=? AND constraint_name=? AND constraint_type='FOREIGN KEY'",
                    Integer.class, table, fk);
            if (count != null && count == 0) {
                jdbc.execute(sql);
                log.info("Applied schema patch: {}", sql);
            }
        } catch (Exception e) {
            log.warn("Schema patch skipped for fk {}.{}: {}", table, fk, e.getMessage());
        }
    }
}
