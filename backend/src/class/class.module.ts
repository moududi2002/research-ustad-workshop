// backend/src/class/class.module.ts

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthModule } from '../auth/auth.module';
import { CertificatesModule } from '../certificates/certificates.module';
import { PaymentReceiptsModule } from '../payment-receipts/payment-receipts.module';
import { Batch01Module } from '../course/batch-01/batch-01.module';
import { Batch02Module } from '../course/batch-02/batch-02.module';
import { UsaUndergradModule } from '../course/usa-undergrad/usa-undergrad.module';
import { Registration } from '../registrations/registration.entity';
import { ClassAuthGuard } from './auth/class-auth.guard';
import { ClassAcademicController } from './controllers/class-academic.controller';
import { ClassAdminController } from './controllers/class-admin.controller';
import { ClassAssessController } from './controllers/class-assess.controller';
import { ClassAssessLearnController } from './controllers/class-assess-learn.controller';
import {
  ClassCertificatesController,
  ClassCertificatesLearnController,
} from './controllers/class-certificates.controller';
import { ClassReportsController } from './controllers/class-reports.controller';
import {
  ClassPerformanceController,
  ClassPerformanceLearnController,
} from './controllers/class-performance.controller';
import {
  ClassPaymentsController,
  ClassPaymentsLearnController,
} from './controllers/class-payments.controller';
import {
  ClassForumController,
  ClassNoticeMessagesController,
  ClassNotificationsController,
} from './controllers/class-community.controller';
import { ClassFilesController } from './controllers/class-files.controller';
import { ClassEngageController } from './controllers/class-engage.controller';
import { ClassEngageLearnController } from './controllers/class-engage-learn.controller';
import { ClassAuthController } from './controllers/class-auth.controller';
import { ClassChatController } from './controllers/class-chat.controller';
import { ClassProfileController } from './controllers/class-profile.controller';
import { ClassRealtimeGateway } from './gateways/class-realtime.gateway';
import { ClassDevicesController } from './controllers/class-devices.controller';
import { ClassLearningController } from './controllers/class-learning.controller';
import { ClassResourcesController } from './controllers/class-resources.controller';
import { ClassScheduleController } from './controllers/class-schedule.controller';
import { ClassClassroomController } from './controllers/class-classroom.controller';
import { ClassFinanceController } from './controllers/class-finance.controller';
import { ClassFinanceService } from './services/class-finance.service';
import { ClassOutreachController } from './controllers/class-outreach.controller';
import { ClassStudentProfileController } from './controllers/class-student-profile.controller';
import { ClassStudentProfileService } from './services/class-student-profile.service';
import { ClassOutreachService } from './services/class-outreach.service';
import { ClassOutreachDeliveryService } from './services/class-outreach-delivery.service';
import { ClassClassroomService } from './services/class-classroom.service';
import { ClassStudentRegistrationController } from './controllers/class-student-registration.controller';
import { ClassDatabaseService } from './database/class-database.service';
import { ClassAssignmentsService } from './services/class-assignments.service';
import { ClassBatchAccessService } from './services/class-batch-access.service';
import {
  AssignmentIdPipe,
  BatchIdPipe,
  ClassLinkNamesService,
  ExamIdPipe,
} from './services/class-link-names.service';
import { ClassBatchManagementController } from './controllers/class-batch-management.controller';
import { ClassBatchManagementService } from './services/class-batch-management.service';
import { ClassFilesService } from './services/class-files.service';
import { ClassExamsService } from './services/class-exams.service';
import { ClassResultsService } from './services/class-results.service';
import { ClassPerformanceService } from './services/class-performance.service';
import { ClassResultPdfService } from './services/class-result-pdf.service';
import { ClassAttendanceService } from './services/class-attendance.service';
import { ClassCertificatesService } from './services/class-certificates.service';
import { ClassCertificateDeliveryService } from './services/class-certificate-delivery.service';
import { ClassReportsService } from './services/class-reports.service';
import { ClassForumService } from './services/class-forum.service';
import { ClassPaymentsService } from './services/class-payments.service';
import { ClassBackupService } from './services/class-backup.service';
import { ClassBackupController } from './controllers/class-backup.controller';
import {
  ClassProgramsController,
  ClassProgramsLearnController,
} from './controllers/class-programs.controller';
import { ClassSiteController } from './controllers/class-site.controller';
import { ClassSiteService } from './services/class-site.service';
import { SiteAdminGuard } from './auth/site-admin.guard';
import { ClassProgramSourcesService } from './services/class-program-sources.service';
import { ClassProgramsService } from './services/class-programs.service';
import { ClassStudentRegistryService } from './services/class-student-registry.service';
import { ClassTeamMembersService } from './services/class-team-members.service';
import { ClassNotificationsService } from './services/class-notifications.service';
import { ClassMessagesService } from './services/class-messages.service';
import { ClassMessageDeliveryService } from './services/class-message-delivery.service';
import { ClassNoticesService } from './services/class-notices.service';
import { ClassAuditService } from './services/class-audit.service';
import { ClassAuthService } from './services/class-auth.service';
import { ClassChatService } from './services/class-chat.service';
import { ClassProfileService } from './services/class-profile.service';
import { ClassRealtimeService } from './services/class-realtime.service';
import { ClassChangeWatcher } from './services/class-change-watcher.service';
import { ClassDevicesService } from './services/class-devices.service';
import { ClassCoursesService } from './services/class-courses.service';
import { ClassCurriculumService } from './services/class-curriculum.service';
import { ClassEnrollmentsService } from './services/class-enrollments.service';
import { ClassLearningService } from './services/class-learning.service';
import { ClassMuxService } from './services/class-mux.service';
import { ClassResourcesService } from './services/class-resources.service';
import { ClassScheduleService } from './services/class-schedule.service';
import { ClassMailService } from './services/class-mail.service';
import { ClassPasswordService } from './services/class-password.service';
import { ClassStudentRegistrationService } from './services/class-student-registration.service';
import { ClassUsersService } from './services/class-users.service';

import { ActivitiesController as LiveActivitiesController } from './classroom-live/activities/activities.controller';
import { ActivitiesGateway as LiveActivitiesGateway } from './classroom-live/activities/activities.gateway';
import { ActivitiesService as LiveActivitiesService } from './classroom-live/activities/activities.service';
import { IcebreakerController as LiveIcebreakerController } from './classroom-live/icebreaker/icebreaker.controller';
import { IcebreakerGateway as LiveIcebreakerGateway } from './classroom-live/icebreaker/icebreaker.gateway';
import { IcebreakerService as LiveIcebreakerService } from './classroom-live/icebreaker/icebreaker.service';
import { LiveAccessGuard } from './classroom-live/live-access.guard';
import { GroupsController as LiveGroupsController } from './classroom-live/groups/groups.controller';
import { GroupsGateway as LiveGroupsGateway } from './classroom-live/groups/groups.gateway';
import { GroupsService as LiveGroupsService } from './classroom-live/groups/groups.service';
import { LiveAccessService } from './classroom-live/live-access.service';
import { LiveEvents } from './classroom-live/live-events';
import { LiveStore } from './classroom-live/live-store';

@Module({
  imports: [
    // Shared MongoDB connection + confirmed Batch-01 enrollments.
    Batch01Module,
    Batch02Module,
    UsaUndergradModule,
    // JwtService.
    AuthModule,
    // CertificatePdfService (the Workshop-01 certificate renderer).
    CertificatesModule,
    // PaymentReceiptsService (the existing receipt PDF renderer).
    PaymentReceiptsModule,
    // Workshop registrations (MySQL) are read for the Student ID and the
    // program lists.
    TypeOrmModule.forFeature([Registration]),
  ],
  controllers: [
    ClassAuthController,
    ClassDevicesController,
    ClassChatController,
    ClassProfileController,
    ClassStudentRegistrationController,
    ClassAdminController,
    ClassAcademicController,
    ClassLearningController,
    ClassScheduleController,
    ClassClassroomController,
    ClassFinanceController,
    ClassOutreachController,
    ClassStudentProfileController,
    ClassResourcesController,
    ClassFilesController,
    ClassAssessController,
    ClassAssessLearnController,
    ClassPerformanceController,
    ClassPerformanceLearnController,
    ClassEngageController,
    ClassEngageLearnController,
    ClassCertificatesController,
    ClassCertificatesLearnController,
    ClassReportsController,
    ClassForumController,
    ClassNotificationsController,
    ClassNoticeMessagesController,
    ClassPaymentsController,
    ClassPaymentsLearnController,
    ClassBackupController,
    ClassProgramsController,
    ClassProgramsLearnController,
    ClassBatchManagementController,
    // Read by the main website (researchustad.org).
    ClassSiteController,
    // Live classroom (ice-breakers, activities) of Batch-02 onwards.
    LiveIcebreakerController,
    LiveActivitiesController,
    LiveGroupsController,
  ],
  providers: [
    ClassDatabaseService,
    ClassAuditService,
    ClassBatchManagementService,
    LiveStore,
    LiveEvents,
    LiveAccessService,
    LiveAccessGuard,
    LiveIcebreakerService,
    LiveActivitiesService,
    LiveIcebreakerGateway,
    LiveActivitiesGateway,
    LiveGroupsService,
    LiveGroupsGateway,
    ClassAuthService,
    ClassClassroomService,
    ClassFinanceService,
    ClassOutreachService,
    ClassStudentProfileService,
    ClassOutreachDeliveryService,
    ClassDevicesService,
    ClassChatService,
    ClassProfileService,
    ClassRealtimeService,
    ClassChangeWatcher,
    ClassRealtimeGateway,
    ClassMailService,
    ClassPasswordService,
    ClassStudentRegistrationService,
    ClassUsersService,
    ClassCoursesService,
    ClassCurriculumService,
    ClassEnrollmentsService,
    ClassLearningService,
    ClassScheduleService,
    ClassMuxService,
    ClassResourcesService,
    ClassFilesService,
    ClassBatchAccessService,
    ClassLinkNamesService,
    BatchIdPipe,
    ExamIdPipe,
    AssignmentIdPipe,
    ClassExamsService,
    ClassAssignmentsService,
    ClassResultsService,
    ClassPerformanceService,
    ClassResultPdfService,
    ClassAttendanceService,
    ClassNoticesService,
    ClassCertificatesService,
    ClassCertificateDeliveryService,
    ClassReportsService,
    ClassForumService,
    ClassNotificationsService,
    ClassMessagesService,
    ClassMessageDeliveryService,
    ClassPaymentsService,
    ClassBackupService,
    ClassProgramSourcesService,
    ClassStudentRegistryService,
    ClassProgramsService,
    ClassTeamMembersService,
    ClassSiteService,
    SiteAdminGuard,
    ClassAuthGuard,
  ],
  // Later steps (courses, exams ...) import these.
  exports: [
    ClassDatabaseService,
    ClassAuditService,
    ClassAuthService,
    ClassAuthGuard,
    ClassCoursesService,
    ClassCurriculumService,
    ClassEnrollmentsService,
  ],
})
export class ClassModule {}